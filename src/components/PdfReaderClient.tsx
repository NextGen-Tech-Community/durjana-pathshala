'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Download,
  Headphones,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  StickyNote,
  Trash2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { formatDuration, toBnNumber } from '@/lib/utils';

type DisplayTheme = 'eink' | 'sepia' | 'light' | 'dark';
type ReaderMode = 'READ' | 'LISTEN';

interface PdfReaderClientProps {
  book: {
    id: string;
    title: string;
    titleBn: string;
    slug: string;
    bookType: 'FREE' | 'PREMIUM';
    pageCount: number;
    authorName: string;
    authorNameBn: string;
    language: string;
  };
  access: { canRead: boolean; canDownload: boolean; reason: string };
  initialPage: number;
  initialMode: ReaderMode;
  hasDbProgress: boolean;
  initialBookmarks: { id: string; pageNumber: number; title: string | null }[];
  initialNotes: { id: string; pageNumber: number; note: string; createdAt: string }[];
}

interface SearchHit {
  page: number;
  snippet: string;
}

export function PdfReaderClient({
  book,
  access,
  initialPage,
  initialMode,
  hasDbProgress,
  initialBookmarks,
  initialNotes,
}: PdfReaderClientProps) {
  const { lang, t, user } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  const [numPages, setNumPages] = useState(book.pageCount || 1);
  const [pageNumber, setPageNumber] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [mode, setMode] = useState<ReaderMode>(initialMode);
  const [theme, setTheme] = useState<DisplayTheme>('eink');
  const [scale, setScale] = useState(1.18);
  const [rotation, setRotation] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zenChromeHidden, setZenChromeHidden] = useState(false);
  const [pageFlipKey, setPageFlipKey] = useState(0);

  const [loadingPdf, setLoadingPdf] = useState(access.canRead);
  const [pdfError, setPdfError] = useState('');
  const [syncBadge, setSyncBadge] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Side drawers
  const [activePanel, setActivePanel] = useState<'none' | 'bookmarks' | 'notes' | 'search'>('none');
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [notes, setNotes] = useState(initialNotes);
  const [newNote, setNewNote] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  // Unified Listen (Read-Aloud Page Sync) state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const [autoTurnPages, setAutoTurnPages] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [currentSpokenLine, setCurrentSpokenLine] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [pageTextCache, setPageTextCache] = useState<Record<number, string>>({});

  // Refs to avoid stale closures during speech callbacks & pagehide beacon
  const pageRef = useRef(pageNumber);
  const numPagesRef = useRef(numPages);
  const modeRef = useRef(mode);
  const autoTurnRef = useRef(autoTurnPages);
  const speechRateRef = useRef(speechRate);
  const isSpeakingRef = useRef(isSpeaking);
  const speechSessionRef = useRef(0);

  useEffect(() => { pageRef.current = pageNumber; }, [pageNumber]);
  useEffect(() => { numPagesRef.current = numPages; }, [numPages]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { autoTurnRef.current = autoTurnPages; }, [autoTurnPages]);
  useEffect(() => { speechRateRef.current = speechRate; }, [speechRate]);
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);

  const title = pickLang(lang, book.title, book.titleBn);
  const isCurrentBookmarked = bookmarks.some((b) => b.pageNumber === pageNumber);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSecRef = useRef(0);

  // Persist unified Read + Listen progress immediately to Neon DB + localStorage
  const persistProgress = useCallback(
    (targetPage: number, targetTotal: number, targetMode: ReaderMode, addSec = 5) => {
      if (!access.canRead) return;
      const safePage = Math.min(Math.max(1, targetPage), Math.max(1, targetTotal));

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(
            `dp_sync_${book.id}`,
            JSON.stringify({
              currentPage: safePage,
              totalPages: targetTotal,
              lastMode: targetMode,
              updatedAt: Date.now(),
            })
          );
        } catch {
          // ignore storage quota
        }
      }

      if (!user) return;
      setSyncBadge('saving');
      pendingSecRef.current += addSec;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const secs = pendingSecRef.current;
        pendingSecRef.current = 0;
        fetch('/api/v1/reading-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            bookId: book.id,
            currentPage: safePage,
            totalPages: targetTotal,
            lastMode: targetMode,
            addSeconds: secs,
          }),
        })
          .then((r) => {
            if (r.ok) {
              setSyncBadge('saved');
              setTimeout(() => setSyncBadge('idle'), 1600);
            }
          })
          .catch(() => setSyncBadge('idle'));
      }, 350);
    },
    [access.canRead, book.id, user]
  );

  // Restore guest localStorage progress if not signed in / no DB row yet
  useEffect(() => {
    if (hasDbProgress || typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(`dp_sync_${book.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.currentPage > 1) {
          setPageNumber(parsed.currentPage);
          setPageInput(String(parsed.currentPage));
        }
      }
    } catch {
      // ignore
    }
  }, [book.id, hasDbProgress]);

  // Guaranteed save on tab hide / close / logout via sendBeacon
  useEffect(() => {
    if (!access.canRead || !user) return;
    const flushOnLeave = () => {
      const payload = JSON.stringify({
        bookId: book.id,
        currentPage: pageRef.current,
        totalPages: numPagesRef.current,
        lastMode: modeRef.current,
        addSeconds: 5,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/v1/reading-progress', new Blob([payload], { type: 'text/plain' }));
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushOnLeave();
    };
    window.addEventListener('pagehide', flushOnLeave);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', flushOnLeave);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [access.canRead, book.id, user]);

  // Load browser SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechSupported(false);
      return;
    }
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
        setSelectedVoiceURI((prev) => {
          if (prev) return prev;
          const preferred =
            available.find((v) => v.lang.toLowerCase().startsWith('en')) || available[0];
          return preferred?.voiceURI || '';
        });
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepRemaining <= 0) return;
    const id = setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev <= 1) {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            speechSessionRef.current++;
            window.speechSynthesis.cancel();
          }
          setIsSpeaking(false);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sleepRemaining]);

  // Load PDF document via PDF.js
  useEffect(() => {
    if (!access.canRead) return;
    let cancelled = false;

    async function loadPdf() {
      setLoadingPdf(true);
      setPdfError('');
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const loadingTask = pdfjsLib.getDocument({
          url: `/api/v1/reader/${book.id}/pdf`,
          withCredentials: true,
        });
        const doc = await loadingTask.promise;
        if (cancelled) return;

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        const safePage = Math.min(Math.max(1, pageRef.current), doc.numPages);
        setPageNumber(safePage);
        setPageInput(String(safePage));
        setLoadingPdf(false);
      } catch (err) {
        console.error('PDF load error:', err);
        if (!cancelled) {
          setPdfError(
            lang === 'bn'
              ? 'PDF ফাইলটি লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Could not load PDF document. Please retry.'
          );
          setLoadingPdf(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [access.canRead, book.id, lang]);

  // Extract clean text from a PDF page for Read-Aloud Narration
  const extractPageText = useCallback(
    async (pageNum: number): Promise<string> => {
      if (pageTextCache[pageNum]) return pageTextCache[pageNum];
      const doc = pdfDocRef.current;
      if (!doc) return '';
      try {
        const page = await doc.getPage(pageNum);
        const content = await page.getTextContent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const joined = content.items.map((item: any) => item.str || '').join(' ').replace(/\s+/g, ' ').trim();
        setPageTextCache((prev) => ({ ...prev, [pageNum]: joined }));
        return joined;
      } catch {
        return '';
      }
    },
    [pageTextCache]
  );

  // Render high-DPI PDF canvas onto the E-Ink screen
  const renderPage = useCallback(async (pageNum: number, zoom: number, rot: number) => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas) return;

    try {
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
      const page = await doc.getPage(pageNum);
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

      // Responsive fit for narrow screens
      const viewportBase = page.getViewport({ scale: 1, rotation: rot });
      const maxWidth = typeof window !== 'undefined' ? Math.min(window.innerWidth - 48, 860) : 720;
      const fitScale = Math.min(zoom, maxWidth / viewportBase.width);
      const effectiveScale = Math.max(0.55, fitScale);

      const viewport = page.getViewport({ scale: effectiveScale * dpr, rotation: rot });
      const displayViewport = page.getViewport({ scale: effectiveScale, rotation: rot });

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(displayViewport.width)}px`;
      canvas.style.height = `${Math.floor(displayViewport.height)}px`;

      const task = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      await task.promise;
    } catch {
      // ignore cancelled render
    }
  }, []);

  useEffect(() => {
    if (!loadingPdf && pdfDocRef.current) {
      renderPage(pageNumber, scale, rotation);
    }
  }, [loadingPdf, pageNumber, scale, rotation, renderPage]);

  const stopSpeech = useCallback(() => {
    speechSessionRef.current++;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Core Unified Page-by-Page Speech Engine (auto-advances page & saves to DB!)
  const startSpeakingPage = useCallback(
    async (targetPage: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const sessionId = ++speechSessionRef.current;
      window.speechSynthesis.cancel();

      setIsSpeaking(true);
      const text = await extractPageText(targetPage);
      if (speechSessionRef.current !== sessionId) return;

      const cleanText =
        text ||
        `Page ${targetPage} of ${book.title}.`;

      // Split into natural readable sentences/chunks so SpeechSynthesis never stalls on long pages
      const chunks =
        cleanText
          .match(/[^.!?\u0964]+[.!?\u0964]*/g)
          ?.map((s) => s.trim())
          .filter(Boolean) || [cleanText];

      let idx = 0;

      const speakNextChunk = () => {
        if (speechSessionRef.current !== sessionId) return;
        if (idx >= chunks.length) {
          // Finished this page! Auto-advance to next page & sync unified cursor to Neon DB!
          if (autoTurnRef.current && targetPage < numPagesRef.current) {
            const nextPage = targetPage + 1;
            setPageNumber(nextPage);
            setPageInput(String(nextPage));
            setPageFlipKey((k) => k + 1);
            persistProgress(nextPage, numPagesRef.current, 'LISTEN', 12);
            startSpeakingPage(nextPage);
          } else {
            setIsSpeaking(false);
            setCurrentSpokenLine('');
          }
          return;
        }

        const sentence = chunks[idx++];
        setCurrentSpokenLine(sentence);
        const utter = new SpeechSynthesisUtterance(sentence);
        utter.rate = speechRateRef.current;

        const hasBangla = /[\u0980-\u09FF]/.test(sentence);
        const allVoices = window.speechSynthesis.getVoices();
        const chosen =
          (hasBangla ? allVoices.find((v) => v.lang.toLowerCase().startsWith('bn')) : null) ||
          allVoices.find((v) => v.voiceURI === selectedVoiceURI) ||
          allVoices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
          allVoices[0];

        if (chosen) {
          utter.voice = chosen;
          utter.lang = chosen.lang;
        } else {
          utter.lang = hasBangla ? 'bn-BD' : 'en-US';
        }

        utter.onend = () => {
          if (speechSessionRef.current === sessionId) {
            speakNextChunk();
          }
        };
        utter.onerror = () => {
          if (speechSessionRef.current === sessionId) {
            setIsSpeaking(false);
          }
        };

        window.speechSynthesis.speak(utter);
      };

      speakNextChunk();
    },
    [book.title, extractPageText, persistProgress, selectedVoiceURI]
  );

  // Navigate to a specific page — unified across BOTH Read & Listen modes!
  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.min(numPagesRef.current, Math.max(1, target));
      setPageNumber(clamped);
      setPageInput(String(clamped));
      setPageFlipKey((k) => k + 1);
      persistProgress(clamped, numPagesRef.current, modeRef.current, 6);

      if (modeRef.current === 'LISTEN' && isSpeakingRef.current) {
        startSpeakingPage(clamped);
      }
    },
    [persistProgress, startSpeakingPage]
  );

  // Seamless 1-tap toggle between Read (E-Ink) & Listen (Audio Sync) on the EXACT same page
  const switchMode = useCallback(
    (nextMode: ReaderMode) => {
      if (nextMode === modeRef.current) return;
      setMode(nextMode);
      persistProgress(pageRef.current, numPagesRef.current, nextMode, 3);

      if (nextMode === 'LISTEN') {
        startSpeakingPage(pageRef.current);
      } else {
        stopSpeech();
      }
    },
    [persistProgress, startSpeakingPage, stopSpeech]
  );

  // Restart speech with new speed immediately if currently speaking
  const handleSpeedChange = (newRate: number) => {
    setSpeechRate(newRate);
    speechRateRef.current = newRate;
    if (isSpeakingRef.current) {
      startSpeakingPage(pageRef.current);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        goToPage(pageRef.current + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        goToPage(pageRef.current - 1);
      } else if (e.key === ' ' && modeRef.current === 'LISTEN') {
        e.preventDefault();
        if (isSpeakingRef.current) stopSpeech();
        else startSpeakingPage(pageRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToPage, startSpeakingPage, stopSpeech]);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(pageInput, 10);
    if (!isNaN(num)) goToPage(num);
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement && containerRef.current) {
      await containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const toggleBookmark = async () => {
    if (!user) {
      window.location.href = `/login?next=/reader/${book.id}`;
      return;
    }
    const res = await fetch('/api/v1/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookId: book.id,
        pageNumber,
        title: `${lang === 'bn' ? 'পৃষ্ঠা' : 'Page'} ${pageNumber}`,
        toggle: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.removed) {
        setBookmarks((prev) => prev.filter((b) => b.pageNumber !== pageNumber));
      } else if (data.bookmark) {
        setBookmarks((prev) => [...prev, data.bookmark].sort((a, b) => a.pageNumber - b.pageNumber));
      }
    }
  };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = `/login?next=/reader/${book.id}`;
      return;
    }
    if (!newNote.trim()) return;
    const res = await fetch('/api/v1/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId: book.id, pageNumber, note: newNote }),
    });
    const data = await res.json();
    if (res.ok && data.note) {
      setNotes((prev) => [data.note, ...prev]);
      setNewNote('');
    }
  };

  const deleteNote = async (id: string) => {
    const res = await fetch('/api/v1/notes', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSearchInPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = pdfDocRef.current;
    const q = searchTerm.trim().toLowerCase();
    if (!doc || !q) return;
    setSearching(true);
    const hits: SearchHit[] = [];
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        const text = await extractPageText(i);
        const idx = text.toLowerCase().indexOf(q);
        if (idx !== -1) {
          const start = Math.max(0, idx - 35);
          const end = Math.min(text.length, idx + q.length + 55);
          hits.push({ page: i, snippet: `…${text.slice(start, end)}…` });
        }
      }
      setSearchHits(hits);
    } finally {
      setSearching(false);
    }
  };

  // Locked Paywall Gate for Premium Books
  if (!access.canRead) {
    return (
      <div className="min-h-screen eink-matte-paper flex items-center justify-center p-4">
        <div className="paper-card rounded-3xl max-w-md w-full p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#141413] text-[#D8B46A] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-editorial text-2xl font-bold text-[#141413]">{t.reader.lockedTitle}</h1>
            <p className="text-sm font-semibold text-[#174236]">{title}</p>
            <p className="text-sm text-[#5E5C56] leading-relaxed">{t.reader.lockedDesc}</p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              href="/pricing"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#174236] text-white font-bold text-sm hover:bg-[#103128]"
            >
              <Crown className="w-4 h-4 text-[#D8B46A]" />
              {t.reader.unlockBtn}
            </Link>
            {!user && (
              <Link
                href={`/login?next=/reader/${book.id}`}
                className="w-full py-2.5 rounded-full border border-[#DDDAD0] text-sm font-semibold text-[#141413] hover:bg-[#ECEAE2]"
              >
                {lang === 'bn' ? 'ইতিমধ্যে সাবস্ক্রিপশন আছে? লগইন করুন' : 'Already subscribed? Sign In'}
              </Link>
            )}
            <Link href={`/book/${book.slug}`} className="text-xs text-[#7D7A72] hover:underline pt-1">
              ← {t.reader.back}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Theme-specific E-Ink styles
  const shellClass =
    theme === 'eink'
      ? 'eink-matte-paper text-[#181817]'
      : theme === 'sepia'
        ? 'eink-sepia-paper text-[#2C2115]'
        : theme === 'dark'
          ? 'eink-dark-paper text-[#E4E1DA]'
          : 'bg-[#F9F9F7] text-[#141413]';

  const chromeBarClass =
    theme === 'dark'
      ? 'bg-[#1E1E1C]/90 border-white/10 text-[#E4E1DA]'
      : theme === 'sepia'
        ? 'bg-[#F5EBD8]/90 border-[#DFCFAF] text-[#2C2115]'
        : 'bg-[#F5F3EE]/90 border-black/10 text-[#181817]';

  const paperFrameClass =
    theme === 'eink'
      ? 'bg-[#F1EFE8] border-[#D8D5CB]'
      : theme === 'sepia'
        ? 'bg-[#F6ECDA] border-[#E0CFAF]'
        : theme === 'dark'
          ? 'bg-[#1D1D1B] border-white/10'
          : 'bg-white border-[#E4E2DC]';

  const canvasFilterClass =
    theme === 'eink'
      ? 'eink-canvas-matte'
      : theme === 'sepia'
        ? 'eink-canvas-sepia'
        : theme === 'dark'
          ? 'eink-canvas-dark'
          : '';

  const progressPct = Math.round((pageNumber / Math.max(1, numPages)) * 100);

  return (
    <div ref={containerRef} className={`min-h-screen flex flex-col transition-colors duration-300 ${shellClass}`}>
      {/* Floating Magnetic Top Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl px-3 sm:px-6 py-2.5 transition-all duration-300 ${chromeBarClass} ${
          zenChromeHidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Left: Back + Title + Sync indicator */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/book/${book.slug}`}
              className="p-2 rounded-full border border-current/15 hover:bg-current/5 transition-colors shrink-0"
              title={t.reader.back}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-editorial text-sm sm:text-base font-bold truncate max-w-[180px] sm:max-w-[280px]">
                {title}
              </h1>
              <div className="flex items-center gap-2 text-[10px] font-mono opacity-70">
                <span>
                  {lang === 'bn'
                    ? `পৃষ্ঠা ${toBnNumber(pageNumber, 'bn')}/${toBnNumber(numPages, 'bn')} (${toBnNumber(progressPct, 'bn')}%)`
                    : `Page ${pageNumber}/${numPages} (${progressPct}%)`}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[#174236] dark:text-[#86CBB4] font-semibold">
                  <RefreshCw className={`w-2.5 h-2.5 ${syncBadge === 'saving' ? 'animate-spin' : ''}`} />
                  {syncBadge === 'saving'
                    ? lang === 'bn' ? 'সিঙ্ক হচ্ছে...' : 'Syncing...'
                    : lang === 'bn'
                      ? `পৃ. ${toBnNumber(pageNumber, 'bn')} সিঙ্কড`
                      : `Synced P.${pageNumber}`}
                </span>
              </div>
            </div>
          </div>

          {/* Center: 4 E-Ink Paper Display Modes */}
          <div className="flex items-center gap-1 p-1 rounded-full border border-current/15 bg-current/[0.04]">
            {(
              [
                { id: 'eink', label: 'E-Ink' },
                { id: 'sepia', label: 'Sepia' },
                { id: 'light', label: 'Paper' },
                { id: 'dark', label: 'Dark' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  theme === opt.id
                    ? theme === 'dark'
                      ? 'bg-[#E4E1DA] text-[#141413]'
                      : 'bg-[#141413] text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Right: Compact Utility Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.7, +(s - 0.12).toFixed(2)))}
              className="p-2 rounded-full hover:bg-current/10 cursor-pointer"
              title={t.reader.zoomOut}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, +(s + 0.12).toFixed(2)))}
              className="p-2 rounded-full hover:bg-current/10 cursor-pointer"
              title={t.reader.zoomIn}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-2 rounded-full hover:bg-current/10 cursor-pointer hidden sm:inline-flex"
              title={t.reader.rotate}
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'search' ? 'none' : 'search')}
              className={`p-2 rounded-full cursor-pointer ${activePanel === 'search' ? 'bg-[#174236] text-white' : 'hover:bg-current/10'}`}
              title={t.reader.search}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleBookmark}
              className={`p-2 rounded-full cursor-pointer ${isCurrentBookmarked ? 'bg-[#B08943] text-white' : 'hover:bg-current/10'}`}
              title={t.reader.bookmark}
            >
              <Bookmark className={`w-4 h-4 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'notes' ? 'none' : 'notes')}
              className={`p-2 rounded-full cursor-pointer ${activePanel === 'notes' ? 'bg-[#174236] text-white' : 'hover:bg-current/10'}`}
              title={t.reader.notes}
            >
              <StickyNote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-full hover:bg-current/10 cursor-pointer hidden md:inline-flex"
              title={t.reader.fullscreen}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            {access.canDownload && (
              <a
                href={`/api/v1/reader/${book.id}/pdf?download=1`}
                className="ml-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#174236] text-white text-xs font-semibold hover:bg-[#103128]"
                title={t.reader.download}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden md:inline">PDF</span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main Magnetic E-Ink Reading Surface */}
      <div className="flex-1 flex relative overflow-hidden">
        <div className="flex-1 overflow-auto px-3 sm:px-6 pt-5 pb-40 flex flex-col items-center">
          {loadingPdf ? (
            <div className="my-28 flex flex-col items-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#174236]" />
              <p className="text-xs font-mono tracking-wider uppercase opacity-70">
                {lang === 'bn' ? 'ই-ইঙ্ক ডিসপ্লে প্রস্তুত হচ্ছে...' : 'Preparing E-Ink Display...'}
              </p>
            </div>
          ) : pdfError ? (
            <div className="my-20 p-6 rounded-2xl bg-white text-red-700 border border-red-200 max-w-md text-center">
              <p className="text-sm font-medium">{pdfError}</p>
            </div>
          ) : (
            /* Lightweight Magnetic E-Ink Tablet Slate */
            <div
              key={pageFlipKey}
              className={`relative rounded-2xl sm:rounded-[24px] p-2.5 sm:p-5 border eink-bezel eink-page-turn select-none ${paperFrameClass}`}
            >
              {/* Tactile Left/Right Edge Page-Turn Tap Zones */}
              <button
                type="button"
                onClick={() => goToPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                aria-label="Previous Page"
                className="absolute inset-y-0 left-0 w-[16%] z-10 flex items-center justify-start pl-2 opacity-0 hover:opacity-100 transition-opacity disabled:hidden cursor-pointer"
              >
                <span className="p-2 rounded-full bg-black/10 backdrop-blur-xs">
                  <ChevronLeft className="w-5 h-5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => goToPage(pageNumber + 1)}
                disabled={pageNumber >= numPages}
                aria-label="Next Page"
                className="absolute inset-y-0 right-0 w-[16%] z-10 flex items-center justify-end pr-2 opacity-0 hover:opacity-100 transition-opacity disabled:hidden cursor-pointer"
              >
                <span className="p-2 rounded-full bg-black/10 backdrop-blur-xs">
                  <ChevronRight className="w-5 h-5" />
                </span>
              </button>

              {/* Center tap toggles distraction-free chrome */}
              <div
                onClick={() => setZenChromeHidden((h) => !h)}
                title={lang === 'bn' ? 'টুলবার লুকাতে/দেখাতে ট্যাপ করুন' : 'Tap center to toggle distraction-free view'}
                className="cursor-pointer overflow-hidden rounded-lg"
              >
                <canvas ref={canvasRef} className={`block ${canvasFilterClass}`} />
              </div>

              {/* Subtle E-Ink Bottom Page Footer */}
              <div className="mt-2.5 px-2 flex items-center justify-between text-[10px] font-mono opacity-55">
                <span className="truncate max-w-[60%]">{title}</span>
                <span>
                  {pageNumber} / {numPages} · {progressPct}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Optional Side Drawer (Search / Bookmarks / Notes) */}
        {activePanel !== 'none' && (
          <aside
            className={`w-80 sm:w-96 border-l p-5 overflow-y-auto shrink-0 space-y-5 backdrop-blur-xl ${chromeBarClass}`}
          >
            <div className="flex items-center justify-between border-b border-current/10 pb-3">
              <div className="flex gap-1.5">
                {(['search', 'bookmarks', 'notes'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActivePanel(tab)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      activePanel === tab ? 'bg-[#174236] text-white' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {tab === 'search' ? t.reader.search : tab === 'bookmarks' ? t.reader.bookmark : t.reader.notes}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setActivePanel('none')} className="p-1 rounded-full hover:bg-current/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === 'search' && (
              <div className="space-y-4">
                <form onSubmit={handleSearchInPdf} className="flex gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={lang === 'bn' ? 'বইয়ের ভেতর শব্দ খুঁজুন...' : 'Find word in PDF...'}
                    className="flex-1 px-3 py-2 rounded-xl bg-white text-[#141413] border border-[#DDDAD0] text-xs"
                  />
                  <button type="submit" disabled={searching} className="px-3.5 py-2 rounded-xl bg-[#141413] text-white text-xs font-semibold cursor-pointer">
                    {searching ? '...' : lang === 'bn' ? 'খুঁজুন' : 'Go'}
                  </button>
                </form>
                <div className="space-y-2">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToPage(hit.page)}
                      className="w-full text-left p-3 rounded-xl border border-current/10 hover:border-[#174236] text-xs space-y-1 cursor-pointer"
                    >
                      <span className="font-bold text-[#174236]">{t.reader.page} {hit.page}</span>
                      <p className="opacity-80 line-clamp-2">{hit.snippet}</p>
                    </button>
                  ))}
                  {searchTerm && !searching && searchHits.length === 0 && (
                    <p className="text-xs opacity-65">{lang === 'bn' ? 'কোনো মিল পাওয়া যায়নি।' : 'No matches found.'}</p>
                  )}
                </div>
              </div>
            )}

            {activePanel === 'bookmarks' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className="w-full py-2.5 rounded-xl bg-[#B08943] text-white text-xs font-semibold cursor-pointer"
                >
                  {isCurrentBookmarked
                    ? lang === 'bn' ? `পৃষ্ঠা ${pageNumber} বুকমার্ক সরান` : `Remove Bookmark (P.${pageNumber})`
                    : lang === 'bn' ? `পৃষ্ঠা ${pageNumber} বুকমার্ক করুন` : `Bookmark Page ${pageNumber}`}
                </button>
                {bookmarks.length === 0 ? (
                  <p className="text-xs opacity-65">{lang === 'bn' ? 'কোনো বুকমার্ক নেই।' : 'No bookmarks yet.'}</p>
                ) : (
                  bookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => goToPage(bm.pageNumber)}
                      className="w-full text-left p-3 rounded-xl border border-current/15 hover:border-[#174236] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-semibold">{bm.title || `Page ${bm.pageNumber}`}</span>
                      <span className="font-mono font-bold text-[#174236]">#{bm.pageNumber}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {activePanel === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={saveNote} className="space-y-2">
                  <p className="text-xs font-semibold opacity-75">{t.reader.page} {pageNumber}</p>
                  <textarea
                    rows={3}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder={t.reader.notePlaceholder}
                    className="w-full p-2.5 rounded-xl bg-white text-[#141413] border border-[#DDDAD0] text-xs"
                  />
                  <button type="submit" className="w-full py-2 rounded-xl bg-[#174236] text-white text-xs font-semibold cursor-pointer">
                    {t.reader.saveNote}
                  </button>
                </form>
                <div className="space-y-2.5">
                  {notes.map((n) => (
                    <div key={n.id} className="p-3 rounded-xl border border-current/15 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <button type="button" onClick={() => goToPage(n.pageNumber)} className="font-bold text-[#174236] hover:underline cursor-pointer">
                          {t.reader.page} {n.pageNumber}
                        </button>
                        <button type="button" onClick={() => deleteNote(n.id)} className="opacity-60 hover:text-red-600 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="opacity-90 whitespace-pre-wrap">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Floating Magnetic Bottom Dock: Unified Read <-> Listen Switch + Page Scrubber + Live Audio Controls */}
      <div
        className={`fixed bottom-4 inset-x-0 z-30 px-3 sm:px-6 pointer-events-none transition-all duration-300 ${
          zenChromeHidden && mode === 'READ' ? 'translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className={`pointer-events-auto max-w-3xl mx-auto rounded-2xl border backdrop-blur-2xl shadow-2xl p-3 sm:p-4 space-y-3 ${chromeBarClass}`}
        >
          {/* Live Audio Sync Strip (Visible when in LISTEN mode) */}
          {mode === 'LISTEN' && (
            <div className="rounded-xl bg-[#141413] text-[#F8F7F4] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#D8B46A] font-semibold">
                  <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                  {lang === 'bn'
                    ? `অডিও সিঙ্ক · পৃষ্ঠা ${toBnNumber(pageNumber, 'bn')} থেকে শোনা হচ্ছে`
                    : `Audio Sync · Listening from Page ${pageNumber}`}
                </span>
                {sleepRemaining > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#174236] text-white font-mono text-[10px]">
                    ⏱ {formatDuration(sleepRemaining)}
                  </span>
                )}
              </div>

              {currentSpokenLine && (
                <p className="text-xs text-[#D4D1C8] line-clamp-2 italic leading-relaxed">
                  “{currentSpokenLine}”
                </p>
              )}

              {!speechSupported ? (
                <p className="text-xs text-amber-300">
                  Browser speech synthesis is unavailable on this device.
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToPage(pageNumber - 1)}
                      disabled={pageNumber <= 1}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                      title={lang === 'bn' ? 'আগের পৃষ্ঠা' : 'Previous Page'}
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeaking) stopSpeech();
                        else startSpeakingPage(pageNumber);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#174236] hover:bg-[#1E5949] text-white text-xs font-bold cursor-pointer"
                    >
                      {isSpeaking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      {isSpeaking
                        ? lang === 'bn' ? 'বিরতি' : 'Pause'
                        : lang === 'bn' ? `পৃষ্ঠা ${toBnNumber(pageNumber, 'bn')} শুনুন` : `Listen P.${pageNumber}`}
                    </button>

                    <button
                      type="button"
                      onClick={() => goToPage(pageNumber + 1)}
                      disabled={pageNumber >= numPages}
                      className="p-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                      title={lang === 'bn' ? 'পরের পৃষ্ঠা' : 'Next Page'}
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Speed, Sleep Timer, Voice, Auto-Advance */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <select
                      value={speechRate}
                      onChange={(e) => handleSpeedChange(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-white cursor-pointer"
                      title="Speed"
                    >
                      {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                        <option key={r} value={r} className="text-black">
                          {r}x
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15">
                      <Clock className="w-3 h-3 text-[#D8B46A]" />
                      <select
                        value={sleepMinutes}
                        onChange={(e) => {
                          const m = Number(e.target.value);
                          setSleepMinutes(m);
                          setSleepRemaining(m * 60);
                        }}
                        className="bg-transparent text-white focus:outline-none cursor-pointer"
                      >
                        <option value={0} className="text-black">Timer: Off</option>
                        {[5, 10, 15, 30, 45, 60].map((m) => (
                          <option key={m} value={m} className="text-black">{m}m</option>
                        ))}
                      </select>
                    </div>

                    {voices.length > 0 && (
                      <select
                        value={selectedVoiceURI}
                        onChange={(e) => setSelectedVoiceURI(e.target.value)}
                        className="max-w-[115px] px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-white truncate cursor-pointer hidden sm:block"
                        title="Voice"
                      >
                        {voices.slice(0, 12).map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI} className="text-black">
                            {v.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <label className="inline-flex items-center gap-1 text-[11px] text-[#D4D1C8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoTurnPages}
                        onChange={(e) => setAutoTurnPages(e.target.checked)}
                        className="accent-[#D8B46A]"
                      />
                      {lang === 'bn' ? 'অটো-পৃষ্ঠা' : 'Auto-Turn'}
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Unified Bottom Scrubber + 1-Tap Read / Listen Segmented Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Mode Toggle: Read (E-Ink) <-> Listen (Audio Sync) */}
            <div className="inline-flex items-center p-1 rounded-full bg-current/[0.06] border border-current/10">
              <button
                type="button"
                onClick={() => switchMode('READ')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === 'READ'
                    ? 'bg-[#141413] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'পড়ুন (E-Ink)' : 'Read'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('LISTEN')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  mode === 'LISTEN'
                    ? 'bg-[#174236] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'শুনুন (সিঙ্ক)' : 'Listen'}
              </button>
            </div>

            {/* Interactive Page Slider */}
            <div className="flex-1 min-w-[140px] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => goToPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                className="p-1.5 rounded-full border border-current/15 disabled:opacity-30 hover:bg-current/10 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <input
                type="range"
                min={1}
                max={Math.max(1, numPages)}
                value={pageNumber}
                onChange={(e) => goToPage(Number(e.target.value))}
                className="flex-1 accent-[#174236] cursor-pointer"
              />

              <button
                type="button"
                onClick={() => goToPage(pageNumber + 1)}
                disabled={pageNumber >= numPages}
                className="p-1.5 rounded-full border border-current/15 disabled:opacity-30 hover:bg-current/10 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Exact Page Jump Input */}
            <form onSubmit={handlePageJump} className="flex items-center gap-1 text-xs font-mono">
              <input
                type="text"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className={`w-11 text-center py-1 rounded-lg border text-xs font-bold ${
                  theme === 'dark'
                    ? 'bg-[#141413] border-white/20 text-white'
                    : 'bg-white border-black/15 text-[#141413]'
                }`}
              />
              <span className="opacity-65">/ {numPages}</span>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
