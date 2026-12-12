'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Headphones,
  Languages,
  Loader2,
  LogIn,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { toBnNumber } from '@/lib/utils';

interface UploadedBookItem {
  id: string;
  slug: string;
  title: string;
  titleBn: string;
  pageCount: number;
  language: string;
  bookType: 'FREE' | 'PREMIUM';
  createdAt: string;
  currentPage: number;
  lastMode: 'READ' | 'LISTEN';
}

interface QuickUploadClientProps {
  categories: { id: string; name: string; nameBn: string }[];
  initialUploads: UploadedBookItem[];
}

const CHUNK_SIZE = 1.4 * 1024 * 1024; // 1.4MB chunks (safely under Vercel 4.5MB limit)

export function QuickUploadClient({ categories, initialUploads }: QuickUploadClientProps) {
  const { lang, user } = useApp();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [bookLang, setBookLang] = useState<'bn' | 'en' | 'ar' | 'mixed'>('bn');
  const [bookType, setBookType] = useState<'FREE' | 'PREMIUM'>('FREE');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');

  const handleFilePick = (picked: File | null) => {
    setError('');
    if (!picked) return;
    if (!picked.name.toLowerCase().endsWith('.pdf') && !picked.type.includes('pdf')) {
      setError(lang === 'bn' ? 'শুধুমাত্র PDF ফাইল আপলোড করা যাবে।' : 'Please choose a PDF file.');
      return;
    }
    if (picked.size > 60 * 1024 * 1024) {
      setError(lang === 'bn' ? 'PDF ফাইল সর্বোচ্চ ৬০ MB হতে পারবে।' : 'PDF file must be under 60MB.');
      return;
    }
    setFile(picked);
    const cleaned = picked.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
    setTitle(cleaned || 'My PDF Book');
  };

  const handleUploadAndOpen = async (openMode: 'read' | 'listen') => {
    if (!user) {
      router.push('/login?next=/upload');
      return;
    }
    if (!file) {
      setError(lang === 'bn' ? 'প্রথমে একটি PDF ফাইল বাছাই করুন।' : 'Please select a PDF file first.');
      return;
    }

    setError('');
    setUploading(true);
    setProgressPct(5);
    setStatusText(lang === 'bn' ? 'আপলোড শুরু হচ্ছে...' : 'Starting upload...');

    try {
      const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
      const initRes = await fetch('/api/v1/quick-upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || 'application/pdf',
          size: file.size,
          totalChunks,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) throw new Error(initData.error || 'Upload init failed');

      const fileId = initData.fileId as string;
      let detectedPages = 1;

      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(file.size, start + CHUNK_SIZE);
        const blob = file.slice(start, end);

        const fd = new FormData();
        fd.append('fileId', fileId);
        fd.append('chunkIndex', String(i));
        fd.append('chunk', blob, `${file.name}.part${i}`);

        setStatusText(
          lang === 'bn'
            ? `PDF আপলোড হচ্ছে (${i + 1}/${totalChunks})...`
            : `Uploading PDF (${i + 1}/${totalChunks})...`
        );

        const chunkRes = await fetch('/api/v1/quick-upload/chunk', {
          method: 'POST',
          body: fd,
        });
        const chunkData = await chunkRes.json();
        if (!chunkRes.ok) throw new Error(chunkData.error || 'Chunk upload failed');
        if (chunkData.pageCount) detectedPages = chunkData.pageCount;

        setProgressPct(Math.round(((i + 1) / totalChunks) * 82) + 8);
      }

      setStatusText(lang === 'bn' ? 'ই-ইঙ্ক রিডার ও অডিও প্রস্তুত হচ্ছে...' : 'Preparing E-Ink Reader & Audio...');
      const pubRes = await fetch('/api/v1/quick-upload/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pdfFileId: fileId,
          title: title.trim() || file.name.replace(/\.pdf$/i, ''),
          titleBn: title.trim() || file.name.replace(/\.pdf$/i, ''),
          language: bookLang,
          pageCount: detectedPages,
          bookType: user.isAdmin ? bookType : 'FREE',
          categoryId: categoryId || undefined,
          sourceName: sourceName.trim() || undefined,
          sourceUrl: sourceUrl.trim() || undefined,
        }),
      });
      const pubData = await pubRes.json();
      if (!pubRes.ok) throw new Error(pubData.error || 'Failed to publish PDF');

      setProgressPct(100);
      setStatusText(lang === 'bn' ? 'সম্পন্ন! বই খোলা হচ্ছে...' : 'Done! Opening your book...');
      router.push(`/reader/${pubData.book.id}?mode=${openMode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-[82vh] py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7F0EC] text-[#174236] text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          {lang === 'bn' ? '১ ক্লিকে PDF আপলোড · পড়ুন ও শুনুন' : '1-Step PDF Upload · Read & Listen'}
        </span>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141413] tracking-tight">
          {lang === 'bn' ? 'আপনার PDF বই আপলোড করুন' : 'Upload Your PDF Book'}
        </h1>
        <p className="text-sm text-[#5A5852] max-w-xl mx-auto leading-relaxed">
          {lang === 'bn'
            ? 'যেকোনো বাংলা, ইংরেজি বা আরবি PDF আপলোড করে সরাসরি E-Ink ডিসপ্লেতে পড়ুন অথবা ন্যাচারাল ভয়েসে বাংলা অর্থসহ শুনুন। যেখানে শেষ করবেন, পরেরবার ঠিক সেখান থেকেই শুরু হবে।'
            : 'Drop any Bangla, English, or Arabic PDF to read on our Magnetic E-Ink screen or listen with natural neural voice & Bangla meaning — with unified page sync.'}
        </p>
      </div>

      {/* Main Upload Card */}
      {!user ? (
        <div className="paper-card p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#141413] text-white flex items-center justify-center mx-auto">
            <LogIn className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-editorial text-xl font-bold text-[#141413]">
              {lang === 'bn' ? 'PDF আপলোড করতে লগইন করুন' : 'Sign in to Upload PDFs'}
            </h2>
            <p className="text-sm text-[#5A5852]">
              {lang === 'bn'
                ? 'লগইন থাকলে আপনার আপলোড করা বই ও পড়ার/শোনার পৃষ্ঠা সবসময় অ্যাকাউন্টে সেভ থাকবে।'
                : 'Sign in so your uploaded PDFs and unified Read/Listen progress stay synced across devices.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/login?next=/upload"
              className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#174236] transition-colors"
            >
              {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
            </Link>
            <Link
              href="/register"
              className="px-6 py-2.5 rounded-full border border-[#D8D4C9] text-[#141413] text-sm font-semibold hover:bg-[#ECEAE2] transition-colors"
            >
              {lang === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
            </Link>
          </div>
        </div>
      ) : (
        <div className="paper-card p-6 sm:p-8 space-y-6">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFilePick(e.dataTransfer.files?.[0] || null);
            }}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all cursor-pointer ${
              dragActive
                ? 'border-[#174236] bg-[#E7F0EC]/60'
                : file
                  ? 'border-[#174236]/50 bg-[#F3F8F5]'
                  : 'border-[#D5D1C5] bg-[#FAF9F5] hover:border-[#141413]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
            />

            {file ? (
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-xl bg-[#174236] text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-semibold text-[#141413] text-base break-all">{file.name}</p>
                <p className="text-xs text-[#5A5852]">
                  {formatSize(file.size)} ·{' '}
                  <span className="underline text-[#174236]">
                    {lang === 'bn' ? 'অন্য ফাইল বাছাই করুন' : 'Change file'}
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#141413] text-white flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-semibold text-[#141413] text-base">
                    {lang === 'bn'
                      ? 'এখানে PDF ফাইল ড্রপ করুন অথবা ক্লিক করে বাছাই করুন'
                      : 'Drop your PDF file here, or click to browse'}
                  </p>
                  <p className="text-xs text-[#7A7770] mt-1">
                    {lang === 'bn' ? 'সর্বোচ্চ ৬০ MB · বাংলা, ইংরেজি ও আরবি PDF সাপোর্টেড' : 'Up to 60MB · Bangla, English & Arabic PDFs supported'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Simple Book Name & Language Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'বইয়ের নাম (ইচ্ছামতো পরিবর্তন করুন)' : 'Book Title'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={uploading}
                placeholder={lang === 'bn' ? 'যেমন: আমার পছন্দের বই' : 'e.g. My Favorite Book'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm text-[#141413] focus:outline-none focus:border-[#174236]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'বইয়ের ভাষা (ভয়েস ও বাংলা অর্থের জন্য)' : 'Book Language (for Neural Voice)'}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'bn', label: 'বাংলা' },
                    { id: 'en', label: 'English + অর্থ' },
                    { id: 'ar', label: 'العربية + অর্থ' },
                    { id: 'mixed', label: lang === 'bn' ? 'মিশ্র' : 'Mixed' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={uploading}
                    onClick={() => setBookLang(opt.id)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      bookLang === opt.id
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#52504A] border-[#DDDAD0] hover:border-[#141413]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Transparent Source Attribution for Free Online / Public Domain Books */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'সংগ্রহের উৎস (ঐচ্ছিক · কপিরাইট স্বচ্ছতার জন্য)' : 'Source Attribution (Optional)'}
              </label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                disabled={uploading}
                placeholder={lang === 'bn' ? 'যেমন: Internet Archive / Public Domain / নিজের লেখা' : 'e.g. Internet Archive / Public Domain / Original'}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DDDAD0] text-xs text-[#141413] focus:outline-none focus:border-[#174236]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'উৎসের লিংক (ঐচ্ছিক)' : 'Source URL (Optional)'}
              </label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                disabled={uploading}
                placeholder="https://archive.org/..."
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DDDAD0] text-xs text-[#141413] focus:outline-none focus:border-[#174236]"
              />
            </div>
          </div>

          {/* Admin-only quick Free / ৳20 Premium toggle */}
          {user.isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F2EC] border border-[#E6E3DB]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#3A3935]">
                <span>{lang === 'bn' ? 'অ্যাডমিন অপশন:' : 'Admin Option:'}</span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#D8D4C9] text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'bn' ? c.nameBn : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="inline-flex rounded-full bg-white p-0.5 border border-[#D8D4C9] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBookType('FREE')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    bookType === 'FREE' ? 'bg-[#174236] text-white' : 'text-[#52504A]'
                  }`}
                >
                  {lang === 'bn' ? 'ফ্রি বই' : 'Free'}
                </button>
                <button
                  type="button"
                  onClick={() => setBookType('PREMIUM')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    bookType === 'PREMIUM' ? 'bg-[#B08943] text-white' : 'text-[#52504A]'
                  }`}
                >
                  {lang === 'bn' ? 'প্রিমিয়াম (৳২০ পাস)' : 'Premium (৳20)'}
                </button>
              </div>
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#174236]">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {statusText}
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E6E3DB] overflow-hidden">
                <div
                  className="h-full bg-[#174236] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* 2 Big Instant Action Buttons: Read Now vs Listen Now */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={!file || uploading}
              onClick={() => handleUploadAndOpen('read')}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#141413] hover:bg-[#2A2A27] disabled:opacity-40 text-white text-sm font-bold transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              {lang === 'bn' ? 'আপলোড করে এখনই পড়ুন (E-Ink)' : 'Upload & Read Now (E-Ink)'}
            </button>
            <button
              type="button"
              disabled={!file || uploading}
              onClick={() => handleUploadAndOpen('listen')}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#174236] hover:bg-[#103128] disabled:opacity-40 text-white text-sm font-bold transition-all cursor-pointer"
            >
              <Headphones className="w-4 h-4" />
              {lang === 'bn' ? 'আপলোড করে এখনই শুনুন (অর্থসহ)' : 'Upload & Listen Now (Neural Voice)'}
            </button>
          </div>

          {/* Helpful Feature Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#ECE9E0] text-xs text-[#5A5852]">
            <div className="flex items-start gap-2">
              <Headphones className="w-4 h-4 text-[#174236] shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'বাংলা (নবনীতা/প্রদীপ), ইংরেজি ও আরবি ন্যাচারাল নিউরাল ভয়েস'
                  : 'Natural Neural Voices for Bangla, English & Arabic'}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Languages className="w-4 h-4 text-[#B08943] shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'ইংরেজি ও আরবি বাক্য পড়ে সাথে সাথেই বাংলা অর্থ শোনাবে'
                  : 'Speaks Bangla meaning right after English & Arabic sentences'}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <BookOpen className="w-4 h-4 text-[#141413] shrink-0 mt-0.5" />
              <span>
                {lang === 'bn'
                  ? 'যে পৃষ্ঠায় থামবেন, পরেরবার পড়া বা শোনা ঠিক সেখান থেকেই শুরু'
                  : 'Resume Read or Listen from the exact same page anytime'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* User's Recently Uploaded PDFs */}
      {user && initialUploads.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#141413]">
            {lang === 'bn' ? 'আপনার আপলোড করা PDF বইসমূহ' : 'Your Uploaded PDFs'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {initialUploads.map((item) => (
              <div
                key={item.id}
                className="paper-card p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F1EFE8] border border-[#E2DFD6] flex items-center justify-center text-[#174236] shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/book/${item.slug}`}
                      className="block font-semibold text-sm text-[#141413] truncate hover:text-[#174236]"
                    >
                      {lang === 'bn' ? item.titleBn : item.title}
                    </Link>
                    <p className="text-[11px] text-[#7A7770]">
                      {lang === 'bn'
                        ? `পৃষ্ঠা ${toBnNumber(item.currentPage, 'bn')}/${toBnNumber(item.pageCount, 'bn')}`
                        : `Page ${item.currentPage}/${item.pageCount}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/reader/${item.id}?mode=read`}
                    className="px-3 py-1.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2C2A]"
                  >
                    {lang === 'bn' ? 'পড়ুন' : 'Read'}
                  </Link>
                  <Link
                    href={`/reader/${item.id}?mode=listen`}
                    className="px-3 py-1.5 rounded-full bg-[#174236] text-white text-xs font-semibold hover:bg-[#103128]"
                  >
                    {lang === 'bn' ? 'শুনুন' : 'Listen'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
