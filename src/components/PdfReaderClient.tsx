'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  RotateCw,
  Search,
  StickyNote,
  Sun,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
  Loader2,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';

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
  };
  access: { canRead: boolean; canDownload: boolean; reason: string };
  initialPage: number;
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
  initialBookmarks,
  initialNotes,
}: PdfReaderClientProps) {
  const { lang, t, user } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);

  const [numPages, setNumPages] = useState(book.pageCount || 1);
  const [pageNumber, setPageNumber] = useState(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState(String(Math.max(1, initialPage)));
  const [scale, setScale] = useState(1.2);
  const [rotation, setRotation] = useState(0);
  const [nightMode, setNightMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(access.canRead);
  const [pdfError, setPdfError] = useState('');

  const [activePanel, setActivePanel] = useState<'none' | 'bookmarks' | 'notes' | 'search'>('none');
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [notes, setNotes] = useState(initialNotes);
  const [newNote, setNewNote] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const title = pickLang(lang, book.title, book.titleBn);
  const isCurrentBookmarked = bookmarks.some((b) => b.pageNumber === pageNumber);

  // Render current page onto canvas
  const renderPage = useCallback(
    async (pageNum: number, zoom: number, rot: number) => {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas) return;

      try {
        const page = await doc.getPage(pageNum);
        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const viewport = page.getViewport({ scale: zoom * dpr, rotation: rot });
        const displayViewport = page.getViewport({ scale: zoom, rotation: rot });

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(displayViewport.width)}px`;
        canvas.style.height = `${Math.floor(displayViewport.height)}px`;

        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch (err) {
        console.error('Render page error:', err);
      }
    },
    []
  );

  // Load PDF.js document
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
        const safePage = Math.min(Math.max(1, initialPage), doc.numPages);
        setPageNumber(safePage);
        setPageInput(String(safePage));
        setLoadingPdf(false);
      } catch (err) {
        console.error('PDF load error:', err);
        if (!cancelled) {
          setPdfError(
            lang === 'bn'
              ? 'PDF ফাইলটি লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Could not load PDF file. Please try again.'
          );
          setLoadingPdf(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [access.canRead, book.id, initialPage, lang]);

  // Re-render when page, zoom, or rotation changes
  useEffect(() => {
    if (!loadingPdf && pdfDocRef.current) {
      renderPage(pageNumber, scale, rotation);
    }
  }, [loadingPdf, pageNumber, scale, rotation, renderPage]);

  // Auto-save reading progress when logged in
  useEffect(() => {
    if (!access.canRead || !user || loadingPdf) return;
    const timer = setTimeout(() => {
      fetch('/api/v1/reading-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: book.id,
          currentPage: pageNumber,
          totalPages: numPages,
          addSeconds: 15,
        }),
      })
        .then((r) => {
          if (r.ok) {
            setSavedNotice(true);
            setTimeout(() => setSavedNotice(false), 1800);
          }
        })
        .catch(() => {});
    }, 1500);

    return () => clearTimeout(timer);
  }, [access.canRead, user, loadingPdf, book.id, pageNumber, numPages]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setPageNumber((p) => {
          const next = Math.min(numPages, p + 1);
          setPageInput(String(next));
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setPageNumber((p) => {
          const prev = Math.max(1, p - 1);
          setPageInput(String(prev));
          return prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [numPages]);

  const goToPage = (target: number) => {
    const clamped = Math.min(numPages, Math.max(1, target));
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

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
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fullText = textContent.items.map((item: any) => item.str || '').join(' ');
        const idx = fullText.toLowerCase().indexOf(q);
        if (idx !== -1) {
          const start = Math.max(0, idx - 35);
          const end = Math.min(fullText.length, idx + q.length + 55);
          hits.push({
            page: i,
            snippet: `…${fullText.slice(start, end)}…`,
          });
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
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="paper-card rounded-2xl max-w-md w-full p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#FBF4E4] text-[#A67C2E] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-editorial text-2xl font-bold text-[#1E1915]">{t.reader.lockedTitle}</h1>
            <p className="text-sm font-semibold text-[#9E3A24]">{title}</p>
            <p className="text-sm text-[#5C534A] leading-relaxed">{t.reader.lockedDesc}</p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              href="/pricing"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#9E3A24] text-white font-bold text-sm hover:bg-[#7F2D1B]"
            >
              <Crown className="w-4 h-4 text-[#F5D487]" />
              {t.reader.unlockBtn}
            </Link>
            {!user && (
              <Link
                href={`/login?next=/reader/${book.id}`}
                className="w-full py-2.5 rounded-xl border border-[#DDD3C4] text-sm font-semibold text-[#1E1915] hover:bg-[#F2ECE1]"
              >
                {lang === 'bn' ? 'ইতিমধ্যে সাবস্ক্রিপশন আছে? লগইন করুন' : 'Already subscribed? Sign In'}
              </Link>
            )}
            <Link href={`/book/${book.slug}`} className="text-xs text-[#7D7267] hover:underline pt-1">
              ← {t.reader.back}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`min-h-screen flex flex-col transition-colors ${
        nightMode ? 'bg-[#141210] text-[#E6DFD5]' : 'bg-[#EAE3D7] text-[#1E1915]'
      }`}
    >
      {/* Top Reader Toolbar */}
      <header
        className={`sticky top-0 z-30 border-b px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
          nightMode
            ? 'bg-[#1E1B18] border-[#332E29] text-[#E6DFD5]'
            : 'bg-[#FAF7F2] border-[#DDD3C4] text-[#1E1915]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/book/${book.slug}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-current/15 hover:bg-black/5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.reader.back}</span>
          </Link>
          <div className="min-w-0">
            <h1 className="font-editorial text-sm sm:text-base font-bold truncate max-w-[160px] sm:max-w-[280px]">
              {title}
            </h1>
            {savedNotice && (
              <span className="text-[10px] text-[#1B4D3E] dark:text-[#78C2A4] font-medium">
                ✓ {t.reader.progressSaved}
              </span>
            )}
          </div>
        </div>

        {/* Center Page Nav + Zoom */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className="p-1.5 rounded-lg border border-current/15 disabled:opacity-35 hover:bg-black/5 cursor-pointer"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageJump} className="flex items-center gap-1 text-xs font-semibold">
            <input
              type="text"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className={`w-10 text-center py-1 rounded border text-xs ${
                nightMode
                  ? 'bg-[#141210] border-[#3D3730] text-white'
                  : 'bg-white border-[#D5CBB9] text-[#1E1915]'
              }`}
            />
            <span className="opacity-70">/ {numPages}</span>
          </form>

          <button
            type="button"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
            className="p-1.5 rounded-lg border border-current/15 disabled:opacity-35 hover:bg-black/5 cursor-pointer"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-current/15 mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            className="p-1.5 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer"
            title={t.reader.zoomOut}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono w-11 text-center">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)))}
            className="p-1.5 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer"
            title={t.reader.zoomIn}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Right Reader Tools */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActivePanel(activePanel === 'search' ? 'none' : 'search')}
            className={`p-2 rounded-lg border border-current/15 cursor-pointer ${
              activePanel === 'search' ? 'bg-[#9E3A24] text-white border-[#9E3A24]' : 'hover:bg-black/5'
            }`}
            title={t.reader.search}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleBookmark}
            className={`p-2 rounded-lg border border-current/15 cursor-pointer ${
              isCurrentBookmarked ? 'bg-[#A67C2E] text-white border-[#A67C2E]' : 'hover:bg-black/5'
            }`}
            title={t.reader.bookmark}
          >
            <Bookmark className={`w-4 h-4 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setActivePanel(activePanel === 'notes' ? 'none' : 'notes')}
            className={`p-2 rounded-lg border border-current/15 cursor-pointer ${
              activePanel === 'notes' ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]' : 'hover:bg-black/5'
            }`}
            title={t.reader.notes}
          >
            <StickyNote className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="p-2 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer"
            title={t.reader.rotate}
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setNightMode(!nightMode)}
            className="p-2 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer"
            title={nightMode ? t.reader.dayMode : t.reader.nightMode}
          >
            {nightMode ? <Sun className="w-4 h-4 text-[#F5D487]" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-lg border border-current/15 hover:bg-black/5 cursor-pointer hidden sm:inline-flex"
            title={t.reader.fullscreen}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {access.canDownload && (
            <a
              href={`/api/v1/reader/${book.id}/pdf?download=1`}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold hover:bg-[#143B2F] ml-1"
              title={t.reader.download}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">PDF</span>
            </a>
          )}
        </div>
      </header>

      {/* Main Workspace: Canvas + Optional Side Drawer */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* PDF Page Canvas Viewport */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center justify-start">
          {loadingPdf ? (
            <div className="my-20 flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#9E3A24]" />
              <p className="text-sm opacity-75">
                {lang === 'bn' ? 'PDF প্রস্তুত হচ্ছে...' : 'Rendering PDF document...'}
              </p>
            </div>
          ) : pdfError ? (
            <div className="my-20 p-6 rounded-xl bg-white text-red-700 border border-red-200 max-w-md text-center">
              <p className="text-sm font-medium">{pdfError}</p>
            </div>
          ) : (
            <div
              className={`rounded-lg shadow-2xl overflow-hidden transition-all ${
                nightMode ? 'invert-[0.88] hue-rotate-180 contrast-95' : ''
              }`}
            >
              <canvas ref={canvasRef} className="block bg-white" />
            </div>
          )}

          {/* Bottom quick page pager */}
          {!loadingPdf && !pdfError && (
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => goToPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                className="px-4 py-2 rounded-lg bg-[#1E1915] text-white text-xs font-semibold disabled:opacity-35 cursor-pointer"
              >
                ← {lang === 'bn' ? 'পূর্ববর্তী পৃষ্ঠা' : 'Prev Page'}
              </button>
              <span className="text-xs font-semibold opacity-75">
                {t.reader.page} {pageNumber} {t.reader.of} {numPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(pageNumber + 1)}
                disabled={pageNumber >= numPages}
                className="px-4 py-2 rounded-lg bg-[#9E3A24] text-white text-xs font-semibold disabled:opacity-35 cursor-pointer"
              >
                {lang === 'bn' ? 'পরবর্তী পৃষ্ঠা' : 'Next Page'} →
              </button>
            </div>
          )}
        </div>

        {/* Slide-over Side Panel for Search / Bookmarks / Notes */}
        {activePanel !== 'none' && (
          <aside
            className={`w-80 sm:w-96 border-l p-5 overflow-y-auto shrink-0 space-y-5 ${
              nightMode ? 'bg-[#1E1B18] border-[#332E29]' : 'bg-[#FAF7F2] border-[#DDD3C4]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-current/10 pb-3">
              <div className="flex gap-2">
                {(['search', 'bookmarks', 'notes'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActivePanel(tab)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      activePanel === tab ? 'bg-[#9E3A24] text-white' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {tab === 'search'
                      ? t.reader.search
                      : tab === 'bookmarks'
                        ? t.reader.bookmark
                        : t.reader.notes}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="p-1 rounded hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Panel */}
            {activePanel === 'search' && (
              <div className="space-y-4">
                <form onSubmit={handleSearchInPdf} className="flex gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={lang === 'bn' ? 'বইয়ের ভেতর শব্দ লিখুন...' : 'Search word in PDF...'}
                    className="flex-1 px-3 py-2 rounded-lg bg-white text-[#1E1915] border border-[#DDD3C4] text-xs"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="px-3 py-2 rounded-lg bg-[#9E3A24] text-white text-xs font-semibold cursor-pointer"
                  >
                    {searching ? '...' : lang === 'bn' ? 'খুঁজুন' : 'Go'}
                  </button>
                </form>
                <div className="space-y-2">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToPage(hit.page)}
                      className="w-full text-left p-3 rounded-lg border border-current/10 hover:border-[#9E3A24] text-xs space-y-1 cursor-pointer"
                    >
                      <span className="font-bold text-[#9E3A24]">
                        {t.reader.page} {hit.page}
                      </span>
                      <p className="opacity-80 line-clamp-2">{hit.snippet}</p>
                    </button>
                  ))}
                  {searchTerm && !searching && searchHits.length === 0 && (
                    <p className="text-xs opacity-65">
                      {lang === 'bn' ? 'কোনো মিল পাওয়া যায়নি।' : 'No matching text found.'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Bookmarks Panel */}
            {activePanel === 'bookmarks' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className="w-full py-2 rounded-lg bg-[#A67C2E] text-white text-xs font-semibold cursor-pointer"
                >
                  {isCurrentBookmarked
                    ? lang === 'bn'
                      ? `পৃষ্ঠা ${pageNumber} বুকমার্ক সরান`
                      : `Remove Bookmark (Page ${pageNumber})`
                    : lang === 'bn'
                      ? `বর্তমান পৃষ্ঠা (${pageNumber}) বুকমার্ক করুন`
                      : `Bookmark Current Page (${pageNumber})`}
                </button>
                {bookmarks.length === 0 ? (
                  <p className="text-xs opacity-65">
                    {lang === 'bn' ? 'কোনো বুকমার্ক সংরক্ষিত নেই।' : 'No bookmarks saved yet.'}
                  </p>
                ) : (
                  bookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => goToPage(bm.pageNumber)}
                      className="w-full text-left p-3 rounded-lg border border-current/15 hover:border-[#9E3A24] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-semibold">{bm.title || `Page ${bm.pageNumber}`}</span>
                      <span className="text-[#9E3A24] font-bold">#{bm.pageNumber}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Notes Panel */}
            {activePanel === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={saveNote} className="space-y-2">
                  <p className="text-xs font-semibold opacity-75">
                    {t.reader.page} {pageNumber}
                  </p>
                  <textarea
                    rows={3}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder={t.reader.notePlaceholder}
                    className="w-full p-2.5 rounded-lg bg-white text-[#1E1915] border border-[#DDD3C4] text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.reader.saveNote}
                  </button>
                </form>

                <div className="space-y-2.5">
                  {notes.map((n) => (
                    <div key={n.id} className="p-3 rounded-lg border border-current/15 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => goToPage(n.pageNumber)}
                          className="font-bold text-[#9E3A24] hover:underline cursor-pointer"
                        >
                          {t.reader.page} {n.pageNumber}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNote(n.id)}
                          className="opacity-60 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="opacity-90 leading-relaxed whitespace-pre-wrap">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
