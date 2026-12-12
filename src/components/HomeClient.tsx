'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Crown,
  Headphones,
  Mic,
  Play,
  Search,
  CheckCircle2,
  RefreshCw,
  Eye,
  Volume2,
  Upload,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { formatBDT, toBnNumber } from '@/lib/utils';
import { BookCard, BookCardItem } from './BookCard';

interface CategoryItem {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  icon: string | null;
  _count: { books: number; audiobooks: number; podcasts: number };
}

interface AudiobookItem {
  id: string;
  title: string;
  titleBn: string;
  slug: string;
  coverImage: string;
  narrator: string;
  narratorBn: string | null;
  accessType: 'FREE' | 'PREMIUM';
  _count: { chapters: number };
}

interface PodcastItem {
  id: string;
  title: string;
  titleBn: string;
  slug: string;
  coverImage: string;
  accessType: 'FREE' | 'PREMIUM';
  speaker: { name: string; nameBn: string };
  _count: { episodes: number };
}

interface ContinueItem {
  bookId: string;
  currentPage: number;
  totalPages: number;
  progressPercent: number;
  lastMode: string;
  book: {
    title: string;
    titleBn: string;
    slug: string;
    coverImage: string;
    author: { name: string; nameBn: string };
  };
}

interface HomeClientProps {
  categories: CategoryItem[];
  featuredBooks: BookCardItem[];
  freeBooks: BookCardItem[];
  premiumBooks: BookCardItem[];
  audiobooks: AudiobookItem[];
  podcasts: PodcastItem[];
  continueReading: ContinueItem[];
  monthlyPrice: number;
  counts: { books: number; audiobooks: number; podcasts: number };
}

export function HomeClient({
  categories,
  featuredBooks,
  freeBooks,
  premiumBooks,
  audiobooks,
  podcasts,
  continueReading,
  monthlyPrice,
  counts,
}: HomeClientProps) {
  const { lang, t } = useApp();
  const router = useRouter();
  const [heroSearch, setHeroSearch] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      router.push(`/books?q=${encodeURIComponent(heroSearch.trim())}`);
    } else {
      router.push('/books');
    }
  };

  return (
    <div className="space-y-24 pb-16">
      {/* Luxury Minimalist Hero + Magnetic E-Ink Preview */}
      <section className="relative overflow-hidden border-b border-[#E6E3DB] bg-gradient-to-b from-[#F8F7F4] via-[#F3F1EB] to-[#EFEDE6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-7">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#174236]">
                {lang === 'bn'
                  ? 'ম্যাগনেটিক ই-ইঙ্ক রিডার · পড়া ও শোনার অটো-সিঙ্ক'
                  : 'Magnetic E-Ink Display · Seamless Read & Listen Sync'}
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#141413] leading-[1.12] tracking-tight">
                {lang === 'bn'
                  ? 'চোখের আরামে পড়ুন, যেখান থেকে থামবেন সেখান থেকেই শুনুন'
                  : 'Read on Matte E-Ink, Listen Right Where You Left Off'}
              </h1>
              <p className="text-base sm:text-lg text-[#5E5C56] leading-relaxed max-w-xl">
                {lang === 'bn'
                  ? 'হালকা ম্যাগনেটিক ই-ইঙ্ক স্ক্রিনের অনুভূতিতে বাংলা ও ইংরেজি PDF বই পড়ুন। ১০ পৃষ্ঠা পড়ে পরের ১০ পৃষ্ঠা শুনুন — পরের বার খুললেই ঠিক ২০ পৃষ্ঠা থেকে শুরু হবে। মাত্র ৳২০/মাসে সম্পূর্ণ লাইব্রেরি আনলক করুন।'
                  : 'Experience a distraction-free E-Ink paper display for Bangla & English PDFs. Read to page 10, listen through page 20, and resume automatically at page 20 on any device — all for ৳20/month.'}
              </p>
            </div>

            {/* Sleek Pill Search */}
            <form onSubmit={handleHeroSearch} className="max-w-xl flex items-center bg-white rounded-full p-1.5 border border-[#DDDAD0] shadow-sm focus-within:border-[#141413] transition-colors">
              <Search className="w-4 h-4 text-[#8C8982] ml-4 shrink-0" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 px-3 py-2 text-sm bg-transparent text-[#141413] placeholder:text-[#99968E] focus:outline-none"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs sm:text-sm font-semibold hover:bg-[#174236] transition-colors cursor-pointer shrink-0"
              >
                {lang === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
            </form>

            {/* Refined Action Row */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#174236] text-white text-sm font-semibold hover:bg-[#103128] transition-colors shadow-sm"
              >
                <Upload className="w-4 h-4" />
                {lang === 'bn' ? 'PDF আপলোড করে পড়ুন / শুনুন' : 'Upload PDF to Read & Listen'}
              </Link>
              <Link
                href="/books"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#2C2C2A] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                {t.hero.ctaExplore}
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#D9D5C9] text-[#141413] text-sm font-semibold hover:bg-[#ECEAE2] transition-colors"
              >
                <Crown className="w-4 h-4 text-[#B08943]" />
                {lang === 'bn'
                  ? `${formatBDT(monthlyPrice, 'bn')}/মাস`
                  : `${formatBDT(monthlyPrice, 'en')}/mo`}
              </Link>
            </div>

            {/* Minimal Metrics */}
            <div className="flex items-center gap-8 pt-4 border-t border-[#E1DED5] text-xs text-[#6B6860]">
              <div>
                <span className="font-editorial text-xl font-bold text-[#141413] block">
                  {toBnNumber(counts.books, lang)}+
                </span>
                {t.hero.statBooks}
              </div>
              <div className="w-px h-8 bg-[#DDDAD0]" />
              <div>
                <span className="font-editorial text-xl font-bold text-[#141413] block">
                  {toBnNumber(counts.audiobooks + counts.podcasts, lang)}+
                </span>
                {t.hero.statAudio}
              </div>
              <div className="w-px h-8 bg-[#DDDAD0]" />
              <div>
                <span className="font-editorial text-xl font-bold text-[#174236] block">
                  {formatBDT(monthlyPrice, lang)}
                </span>
                {lang === 'bn' ? 'প্রতি মাস' : 'Per Month'}
              </div>
            </div>
          </div>

          {/* Right Column: Magnetic Lightweight E-Ink Reader Device Showcase */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[390px] rounded-[28px] bg-[#242422] p-3.5 eink-bezel">
              {/* Thin Magnetic Reader Screen */}
              <div className="rounded-[20px] eink-matte-paper p-5 text-[#1A1A18] space-y-4 border border-black/10">
                {/* Reader Status Strip */}
                <div className="flex items-center justify-between text-[10px] font-mono text-[#6B6860] border-b border-black/10 pb-2">
                  <span>CARTA E-INK · MATTE</span>
                  <span className="flex items-center gap-1 text-[#174236] font-semibold">
                    <RefreshCw className="w-2.5 h-2.5" /> SYNCED · P.20
                  </span>
                </div>

                {/* Live Book Excerpt Mockup */}
                <div className="flex gap-3.5 items-start">
                  <img
                    src="/covers/cover-novel-river.jpg"
                    alt="Book preview"
                    className="w-16 h-24 rounded-md object-cover shadow-md grayscale-[0.35] shrink-0"
                  />
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[10px] uppercase tracking-widest text-[#6B6860]">
                      {lang === 'bn' ? 'অধ্যায় ২ · পৃষ্ঠা ২০' : 'CHAPTER 2 · PAGE 20'}
                    </p>
                    <h3 className="font-editorial text-base font-bold leading-snug text-[#141413]">
                      {lang === 'bn' ? 'পদ্মার তীরে সন্ধ্যা' : 'Twilight on the Padma'}
                    </h3>
                    <p className="text-[11px] leading-relaxed text-[#3F3E3A] line-clamp-3">
                      {lang === 'bn'
                        ? 'সন্ধ্যার কুয়াশা ধীরে ধীরে পদ্মার বুকে নেমে আসছিল। দূরের চরে আলোর রেখা যেন পথচলার নীরব সংকেত...'
                        : 'The evening mist rose slowly from the broad shoulders of the Padma as the wooden boat eased away...'}
                    </p>
                  </div>
                </div>

                {/* Sync Flow Pills (10 -> 20 -> 30) */}
                <div className="rounded-xl bg-black/[0.045] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="inline-flex items-center gap-1 text-[#141413]">
                      <Eye className="w-3 h-3 text-[#174236]" />
                      {lang === 'bn' ? 'পড়া: ১→১০' : 'Read: 1→10'}
                    </span>
                    <span className="text-[#8C8982]">→</span>
                    <span className="inline-flex items-center gap-1 text-[#174236] font-bold">
                      <Volume2 className="w-3 h-3" />
                      {lang === 'bn' ? 'শোনা: ১০→২০' : 'Listen: 10→20'}
                    </span>
                    <span className="text-[#8C8982]">→</span>
                    <span className="text-[#141413] font-semibold">
                      {lang === 'bn' ? 'রিজিউম: ২০' : 'Resume: 20'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/10 overflow-hidden">
                    <div className="w-[62%] h-full bg-[#141413] rounded-full" />
                  </div>
                </div>

                {/* Interactive Try CTA right on the E-Ink device */}
                {featuredBooks[0] && (
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/reader/${featuredBooks[0].id}?mode=read`}
                      className="flex-1 py-2 rounded-xl bg-[#141413] text-[#F8F7F4] text-xs font-semibold text-center hover:bg-[#174236] transition-colors"
                    >
                      {lang === 'bn' ? 'ই-ইঙ্ক রিডার দেখুন' : 'Open E-Ink Reader'}
                    </Link>
                    <Link
                      href={`/reader/${featuredBooks[0].id}?mode=listen`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/80 border border-black/10 text-[#141413] text-xs font-semibold hover:bg-white transition-colors"
                    >
                      <Headphones className="w-3.5 h-3.5 text-[#174236]" />
                      {lang === 'bn' ? 'শুনুন' : 'Listen'}
                    </Link>
                  </div>
                )}
              </div>
              <div className="mt-2.5 flex justify-center">
                <div className="w-12 h-1 rounded-full bg-white/15" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Continue Reading / Listening Bar (Shown automatically when logged-in user has progress!) */}
      {continueReading.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 text-[#174236]" />
              <h2 className="font-editorial text-2xl font-bold text-[#141413]">
                {lang === 'bn' ? 'যেখান থেকে শেষ করেছেন' : 'Continue Reading & Listening'}
              </h2>
            </div>
            <Link href="/dashboard" className="text-xs font-semibold text-[#174236] hover:underline">
              {t.nav.dashboard} →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {continueReading.map((item) => (
              <div key={item.bookId} className="paper-card rounded-2xl p-4 flex items-center gap-4">
                <img
                  src={item.book.coverImage}
                  alt={pickLang(lang, item.book.title, item.book.titleBn)}
                  className="w-14 h-20 rounded-lg object-cover shrink-0 shadow-sm"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#174236]">
                      {lang === 'bn'
                        ? `পৃষ্ঠা ${toBnNumber(item.currentPage, 'bn')} / ${toBnNumber(item.totalPages, 'bn')} · ${item.lastMode === 'LISTEN' ? 'সর্বশেষ শুনেছেন' : 'সর্বশেষ পড়েছেন'}`
                        : `Page ${item.currentPage} of ${item.totalPages} · Last ${item.lastMode === 'LISTEN' ? 'Listened' : 'Read'}`}
                    </p>
                    <Link
                      href={`/book/${item.book.slug}`}
                      className="font-editorial font-bold text-sm text-[#141413] truncate block hover:text-[#174236]"
                    >
                      {pickLang(lang, item.book.title, item.book.titleBn)}
                    </Link>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#ECEAE2] overflow-hidden">
                    <div
                      className="h-full bg-[#174236] rounded-full"
                      style={{ width: `${Math.min(100, Math.max(4, item.progressPercent))}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <Link
                      href={`/reader/${item.bookId}?mode=read`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141413] text-white text-[11px] font-semibold hover:bg-[#174236]"
                    >
                      <BookOpen className="w-3 h-3" />
                      {lang === 'bn' ? `পড়ুন (পৃ. ${toBnNumber(item.currentPage, 'bn')})` : `Read P.${item.currentPage}`}
                    </Link>
                    <Link
                      href={`/reader/${item.bookId}?mode=listen`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ECEAE2] text-[#141413] text-[11px] font-semibold hover:bg-[#174236] hover:text-white transition-colors"
                    >
                      <Headphones className="w-3 h-3" />
                      {lang === 'bn' ? `শুনুন (পৃ. ${toBnNumber(item.currentPage, 'bn')})` : `Listen P.${item.currentPage}`}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Minimalist Category Pill Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413]">
            {t.sections.popularCategories}
          </h2>
          <Link href="/books" className="text-xs sm:text-sm font-semibold text-[#174236] hover:underline flex items-center gap-1">
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/books?category=${cat.slug}`}
              className="px-4 py-2.5 rounded-full bg-white border border-[#E6E3DB] hover:border-[#141413] hover:bg-[#141413] hover:text-white transition-all shrink-0 flex items-center gap-2 text-sm font-medium text-[#141413] shadow-2xs"
            >
              <span>{pickLang(lang, cat.name, cat.nameBn)}</span>
              <span className="text-xs opacity-60">{toBnNumber(cat._count.books, lang)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Books Shelf */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7D7A72]">
              {lang === 'bn' ? 'সম্পাদকের নির্বাচন' : 'Curated Shelf'}
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-0.5">
              {t.sections.featuredBooks}
            </h2>
          </div>
          <Link href="/books" className="text-xs sm:text-sm font-semibold text-[#174236] hover:underline flex items-center gap-1">
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
          {featuredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* Free + Premium Books Shelves */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div className="space-y-6">
          <div className="flex items-end justify-between border-b border-[#E6E3DB] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#174236]">
                {lang === 'bn' ? 'সবার জন্য উন্মুক্ত' : 'Open Access'}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-0.5">
                {t.sections.freeBooks}
              </h2>
            </div>
            <Link href="/books?type=FREE" className="text-xs sm:text-sm font-semibold text-[#174236] hover:underline flex items-center gap-1">
              {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {freeBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-end justify-between border-b border-[#E6E3DB] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B08943]">
                {lang === 'bn' ? 'প্রো মেম্বারশিপ কালেকশন' : 'Included in ৳20/mo Pass'}
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413] mt-0.5">
                {t.sections.premiumBooks}
              </h2>
            </div>
            <Link href="/books?type=PREMIUM" className="text-xs sm:text-sm font-semibold text-[#141413] hover:underline flex items-center gap-1">
              {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {premiumBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* Audiobooks & Podcasts Matte E-Ink Shelf */}
      <section className="eink-matte-paper border-y border-[#E2DFD6] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Headphones className="w-5 h-5 text-[#174236]" />
                <h2 className="font-editorial text-2xl font-bold text-[#141413]">{t.sections.audiobooks}</h2>
              </div>
              <Link href="/audiobooks" className="text-xs font-semibold text-[#174236] hover:underline">
                {t.sections.viewAll} →
              </Link>
            </div>
            <div className="space-y-3">
              {audiobooks.map((ab) => (
                <Link
                  key={ab.id}
                  href={`/audiobooks/${ab.slug}`}
                  className="paper-card paper-card-hover rounded-2xl p-3.5 flex items-center gap-4 group"
                >
                  <img
                    src={ab.coverImage}
                    alt={pickLang(lang, ab.title, ab.titleBn)}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#174236]">
                      {ab.accessType === 'FREE' ? t.sections.free : 'PRO'} · {toBnNumber(ab._count.chapters, lang)} {t.sections.chapters}
                    </span>
                    <h3 className="font-editorial font-bold text-base text-[#141413] group-hover:text-[#174236] truncate">
                      {pickLang(lang, ab.title, ab.titleBn)}
                    </h3>
                    <p className="text-xs text-[#6B6860] truncate">{pickLang(lang, ab.narrator, ab.narratorBn)}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#141413] text-white flex items-center justify-center shrink-0 group-hover:bg-[#174236] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mic className="w-5 h-5 text-[#141413]" />
                <h2 className="font-editorial text-2xl font-bold text-[#141413]">{t.sections.podcasts}</h2>
              </div>
              <Link href="/podcasts" className="text-xs font-semibold text-[#174236] hover:underline">
                {t.sections.viewAll} →
              </Link>
            </div>
            <div className="space-y-3">
              {podcasts.map((pod) => (
                <Link
                  key={pod.id}
                  href={`/podcasts/${pod.slug}`}
                  className="paper-card paper-card-hover rounded-2xl p-3.5 flex items-center gap-4 group"
                >
                  <img
                    src={pod.coverImage}
                    alt={pickLang(lang, pod.title, pod.titleBn)}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#B08943]">
                      {pod.accessType === 'FREE' ? t.sections.free : 'PRO'} · {toBnNumber(pod._count.episodes, lang)} {t.sections.episodes}
                    </span>
                    <h3 className="font-editorial font-bold text-base text-[#141413] group-hover:text-[#174236] truncate">
                      {pickLang(lang, pod.title, pod.titleBn)}
                    </h3>
                    <p className="text-xs text-[#6B6860] truncate">{pickLang(lang, pod.speaker.name, pod.speaker.nameBn)}</p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#141413] text-white flex items-center justify-center shrink-0 group-hover:bg-[#174236] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Eye-Catching Earn by Reading & Publishing Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="paper-card rounded-3xl p-7 sm:p-10 border border-[#DFDCD2] bg-gradient-to-br from-[#FBF9F4] via-[#F4F2EA] to-[#E9F1ED] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#174236] text-white text-[11px] font-bold tracking-wide">
                ✦ {lang === 'bn' ? 'পড়ে ও লিখে আয় করুন' : 'Read & Publish to Earn'}
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413]">
                {lang === 'bn'
                  ? 'বই পড়লেও আয়, আপলোড করলেও আয় — ৳৫০ হলেই বিকাশ/নগদে উইথড্র'
                  : 'Earn by Reading or Publishing — Withdraw via bKash/Nagad at ৳50'}
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/upload"
                className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-bold hover:bg-[#174236] transition-colors"
              >
                {lang === 'bn' ? 'বই আপলোড করুন' : 'Upload Book'}
              </Link>
              <Link
                href="/dashboard"
                className="px-5 py-2.5 rounded-full bg-white border border-[#D8D4C9] text-[#141413] text-xs font-bold hover:bg-[#ECEAE2] transition-colors"
              >
                {lang === 'bn' ? 'আমার ওয়ালেট দেখুন' : 'View My Wallet'}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/90 border border-[#E5E2D9] p-5 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#174236]">
                {lang === 'bn' ? 'লেখক ও কপিরাইট স্বত্বাধিকারী' : 'Authors & Copyright Owners'}
              </span>
              <p className="font-editorial text-2xl font-bold text-[#141413]">
                {lang === 'bn' ? '৳৫০ / ১,০০০ পাঠ' : '৳50 / 1,000 Reads'}
              </p>
              <p className="text-xs text-[#5A5852] leading-relaxed">
                {lang === 'bn'
                  ? 'পাঠক আপনার বইয়ের অন্তত ৫০% পড়লেই ভিউ গণনা হবে। প্রতি ১,০০০ পাঠে ৳৫০ সরাসরি আপনার প্রোফাইল ওয়ালেটে জমা হবে।'
                  : 'Every reader reaching 50%+ of your book counts toward ৳50 per 1,000 qualified reads.'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/90 border border-[#E5E2D9] p-5 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B08943]">
                {lang === 'bn' ? 'নিয়মিত পাঠকদের পুরস্কার' : 'Reader Completion Reward'}
              </span>
              <p className="font-editorial text-2xl font-bold text-[#141413]">
                {lang === 'bn' ? '১০টি বই = ৳৫০' : '10 Books = ৳50'}
              </p>
              <p className="text-xs text-[#5A5852] leading-relaxed">
                {lang === 'bn'
                  ? 'প্রতিটি বই সম্পূর্ণ (১০০%) পড়ে শেষ করলেই ৳৫ রিওয়ার্ড — ১০টি বই শেষ হলেই ৳৫০ জমা হয়ে যাবে!'
                  : 'Complete any book 100% to earn ৳5 per book — 10 completed books unlock ৳50!'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/90 border border-[#E5E2D9] p-5 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#141413]">
                {lang === 'bn' ? 'সহজ উইথড্র ও নিরিবিলি পড়া' : 'Instant Payout & Zero Clutter'}
              </span>
              <p className="font-editorial text-2xl font-bold text-[#141413]">
                {lang === 'bn' ? '৳৫০ হলেই বিকাশ/নগদ' : 'Min ৳50 Payout'}
              </p>
              <p className="text-xs text-[#5A5852] leading-relaxed">
                {lang === 'bn'
                  ? 'ফ্রি পাঠকদের জন্য শুধু ফুটারে বিজ্ঞাপন থাকে — পড়ার মাঝে কোনো পপ-আপ নেই। প্রোফাইল থেকেই ৳৫০ হলে উইথড্র দিন।'
                  : 'Footer-only ads for free readers (zero reading disruption). Withdraw via bKash/Nagad at ৳50.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Dark Matte Membership Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#141413] text-[#F8F7F4] p-8 sm:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D8B46A]">
              {lang === 'bn' ? 'দূর্জনা পাঠশালা প্রো পাস' : 'Durjana Pathshala Reader Pass'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold leading-tight text-white">
              {t.sections.subscribeBannerTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#B5B2A8] max-w-2xl leading-relaxed">
              {t.sections.subscribeBannerDesc}
            </p>
            <div className="flex flex-wrap gap-5 pt-2 text-xs sm:text-sm text-[#DEDBD2]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D8B46A]" />
                {lang === 'bn' ? 'ম্যাগনেটিক ই-ইঙ্ক ডিসপ্লে' : 'Magnetic E-Ink Display'}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D8B46A]" />
                {lang === 'bn' ? 'পড়া ও শোনার অটো-সিঙ্ক' : 'Unified Read & Listen Page Sync'}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D8B46A]" />
                {lang === 'bn' ? 'বিকাশ ও নগদ পেমেন্ট' : 'bKash & Nagad Supported'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-6 text-center space-y-4">
              <p className="text-xs uppercase tracking-widest text-[#B5B2A8]">
                {lang === 'bn' ? 'মাসিক পাঠক পাস' : 'Monthly Reader Pass'}
              </p>
              <p className="font-editorial text-5xl font-bold text-white">
                {formatBDT(monthlyPrice, lang)}
                <span className="text-sm font-normal text-[#B5B2A8] ml-1">{t.subscription.perMonth}</span>
              </p>
              <Link
                href="/pricing"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#F8F7F4] text-[#141413] font-bold text-sm hover:bg-[#D8B46A] transition-colors"
              >
                {t.sections.subscribeNow} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
