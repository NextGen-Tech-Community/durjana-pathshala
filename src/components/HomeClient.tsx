'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Crown,
  Feather,
  GraduationCap,
  Headphones,
  Landmark,
  Mic,
  MoonStar,
  Play,
  Search,
  Sparkles,
  CheckCircle2,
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

interface HomeClientProps {
  categories: CategoryItem[];
  featuredBooks: BookCardItem[];
  freeBooks: BookCardItem[];
  premiumBooks: BookCardItem[];
  audiobooks: AudiobookItem[];
  podcasts: PodcastItem[];
  monthlyPrice: number;
  counts: { books: number; audiobooks: number; podcasts: number };
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  MoonStar,
  GraduationCap,
  Feather,
  Landmark,
  Compass,
};

export function HomeClient({
  categories,
  featuredBooks,
  freeBooks,
  premiumBooks,
  audiobooks,
  podcasts,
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
    <div className="space-y-20 pb-12">
      {/* Editorial Hero Section */}
      <section className="relative border-b border-[#E5DDD0] bg-[#F4EFE6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1E1915] leading-[1.18]">
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-[#4E463E] leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>

            {/* Global Hero Search */}
            <form onSubmit={handleHeroSearch} className="max-w-xl flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#84796D] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-[#D8CEBE] text-sm text-[#1E1915] placeholder:text-[#8E8276] focus:outline-none focus:border-[#9E3A24] shadow-xs"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#9E3A24] text-white text-sm font-semibold hover:bg-[#7F2D1B] transition-colors shadow-xs cursor-pointer shrink-0"
              >
                {lang === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
            </form>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/books"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1E1915] text-white text-sm font-semibold hover:bg-[#322A23] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                {t.hero.ctaExplore}
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#143B2F] transition-colors"
              >
                <Crown className="w-4 h-4 text-[#F5D487]" />
                {lang === 'bn'
                  ? `${formatBDT(monthlyPrice, 'bn')}/মাস সাবস্ক্রাইব করুন`
                  : `Subscribe ${formatBDT(monthlyPrice, 'en')}/mo`}
              </Link>
            </div>

            {/* Library Facts Strip */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#DFD5C6] max-w-lg">
              <div>
                <p className="font-editorial text-2xl font-bold text-[#9E3A24]">
                  {toBnNumber(counts.books, lang)}+
                </p>
                <p className="text-xs text-[#5C534A]">{t.hero.statBooks}</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-bold text-[#1B4D3E]">
                  {toBnNumber(counts.audiobooks + counts.podcasts, lang)}+
                </p>
                <p className="text-xs text-[#5C534A]">{t.hero.statAudio}</p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-bold text-[#1E1915]">
                  {formatBDT(monthlyPrice, lang)}
                </p>
                <p className="text-xs text-[#5C534A]">{t.hero.statPlan}</p>
              </div>
            </div>
          </div>

          {/* Right Editorial Visual */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-[#DDD3C3] shadow-xl bg-[#1E1915]">
              <img
                src="/images/hero-library.jpg"
                alt="Durjana Pathshala Reading Room"
                className="w-full h-[300px] sm:h-[360px] object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1915]/90 via-[#1E1915]/45 to-transparent p-5 text-white">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#F5D487] font-semibold">
                      {lang === 'bn' ? 'মাসিক পাঠক পাস' : 'Monthly Reader Pass'}
                    </p>
                    <p className="font-editorial text-lg font-bold mt-0.5">
                      {lang === 'bn'
                        ? `মাত্র ${formatBDT(monthlyPrice, 'bn')}/মাস — সব প্রিমিয়াম বই ও অডিও`
                        : `Only ${formatBDT(monthlyPrice, 'en')}/mo — All Premium PDFs & Audio`}
                    </p>
                  </div>
                  <Link
                    href="/pricing"
                    className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs transition-colors shrink-0"
                    aria-label="Subscription Plans"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915]">
              {t.sections.popularCategories}
            </h2>
          </div>
          <Link href="/books" className="text-sm font-semibold text-[#9E3A24] hover:underline flex items-center gap-1">
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const Icon = (cat.icon && iconMap[cat.icon]) || BookOpen;
            return (
              <Link
                key={cat.id}
                href={`/books?category=${cat.slug}`}
                className="paper-card paper-card-hover rounded-xl p-4 flex flex-col justify-between gap-3 group"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F2ECE1] text-[#9E3A24] flex items-center justify-center group-hover:bg-[#9E3A24] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-editorial font-bold text-sm text-[#1E1915] line-clamp-1">
                    {pickLang(lang, cat.name, cat.nameBn)}
                  </h3>
                  <p className="text-xs text-[#7D7267] mt-0.5">
                    {toBnNumber(cat._count.books, lang)} {lang === 'bn' ? 'টি বই' : 'books'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Books */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915]">
            {t.sections.featuredBooks}
          </h2>
          <Link href="/books" className="text-sm font-semibold text-[#9E3A24] hover:underline flex items-center gap-1">
            {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {featuredBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* Free vs Premium Split Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Free PDF Books */}
        <div>
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                {lang === 'bn' ? 'সবার জন্য উন্মুক্ত' : 'Open Access'}
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915] mt-0.5">
                {t.sections.freeBooks}
              </h2>
            </div>
            <Link href="/books?type=FREE" className="text-sm font-semibold text-[#1B4D3E] hover:underline flex items-center gap-1">
              {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {freeBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>

        {/* Premium PDF Books */}
        <div>
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#A67C2E]">
                {lang === 'bn' ? 'সাবস্ক্রিপশন কালেকশন' : 'Subscriber Exclusive'}
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915] mt-0.5">
                {t.sections.premiumBooks}
              </h2>
            </div>
            <Link href="/books?type=PREMIUM" className="text-sm font-semibold text-[#9E3A24] hover:underline flex items-center gap-1">
              {t.sections.viewAll} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {premiumBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* Audiobooks & Podcasts Shelf */}
      <section className="bg-[#F2ECE1] border-y border-[#E5DDD0] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Audiobooks */}
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Headphones className="w-5 h-5 text-[#1B4D3E]" />
                <h2 className="font-editorial text-2xl font-bold text-[#1E1915]">
                  {t.sections.audiobooks}
                </h2>
              </div>
              <Link href="/audiobooks" className="text-sm font-semibold text-[#9E3A24] hover:underline">
                {t.sections.viewAll} →
              </Link>
            </div>
            <div className="space-y-4">
              {audiobooks.map((ab) => (
                <Link
                  key={ab.id}
                  href={`/audiobooks/${ab.slug}`}
                  className="paper-card paper-card-hover rounded-xl p-4 flex items-center gap-4 group"
                >
                  <img
                    src={ab.coverImage}
                    alt={pickLang(lang, ab.title, ab.titleBn)}
                    className="w-20 h-20 rounded-lg object-cover shrink-0 border border-[#E5DDD0]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          ab.accessType === 'FREE'
                            ? 'bg-[#E9F3EF] text-[#1B4D3E]'
                            : 'bg-[#FBF4E4] text-[#A67C2E]'
                        }`}
                      >
                        {ab.accessType === 'FREE' ? t.sections.free : t.sections.premium}
                      </span>
                      <span className="text-xs text-[#7D7267]">
                        {toBnNumber(ab._count.chapters, lang)} {t.sections.chapters}
                      </span>
                    </div>
                    <h3 className="font-editorial font-bold text-base text-[#1E1915] group-hover:text-[#9E3A24] truncate">
                      {pickLang(lang, ab.title, ab.titleBn)}
                    </h3>
                    <p className="text-xs text-[#5C534A] mt-0.5 truncate">
                      {t.audio.narrator}: {pickLang(lang, ab.narrator, ab.narratorBn)}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center shrink-0 group-hover:bg-[#9E3A24] transition-colors">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Podcasts */}
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Mic className="w-5 h-5 text-[#9E3A24]" />
                <h2 className="font-editorial text-2xl font-bold text-[#1E1915]">
                  {t.sections.podcasts}
                </h2>
              </div>
              <Link href="/podcasts" className="text-sm font-semibold text-[#9E3A24] hover:underline">
                {t.sections.viewAll} →
              </Link>
            </div>
            <div className="space-y-4">
              {podcasts.map((pod) => (
                <Link
                  key={pod.id}
                  href={`/podcasts/${pod.slug}`}
                  className="paper-card paper-card-hover rounded-xl p-4 flex items-center gap-4 group"
                >
                  <img
                    src={pod.coverImage}
                    alt={pickLang(lang, pod.title, pod.titleBn)}
                    className="w-20 h-20 rounded-lg object-cover shrink-0 border border-[#E5DDD0]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          pod.accessType === 'FREE'
                            ? 'bg-[#E9F3EF] text-[#1B4D3E]'
                            : 'bg-[#FBF4E4] text-[#A67C2E]'
                        }`}
                      >
                        {pod.accessType === 'FREE' ? t.sections.free : t.sections.premium}
                      </span>
                      <span className="text-xs text-[#7D7267]">
                        {toBnNumber(pod._count.episodes, lang)} {t.sections.episodes}
                      </span>
                    </div>
                    <h3 className="font-editorial font-bold text-base text-[#1E1915] group-hover:text-[#9E3A24] truncate">
                      {pickLang(lang, pod.title, pod.titleBn)}
                    </h3>
                    <p className="text-xs text-[#5C534A] mt-0.5 truncate">
                      {t.audio.speaker}: {pickLang(lang, pod.speaker.name, pod.speaker.nameBn)}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#9E3A24] text-white flex items-center justify-center shrink-0 group-hover:bg-[#7F2D1B] transition-colors">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Monthly ৳20 Subscription Callout Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#1B4D3E] text-[#FAF7F2] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-lg">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5D487]">
              <Sparkles className="w-4 h-4" />
              {lang === 'bn' ? 'দূর্জনা পাঠশালা মেম্বারশিপ' : 'Durjana Pathshala Membership'}
            </div>
            <h2 className="font-editorial text-2xl sm:text-4xl font-bold leading-tight text-white">
              {t.sections.subscribeBannerTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#D7E6DF] max-w-2xl leading-relaxed">
              {t.sections.subscribeBannerDesc}
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs sm:text-sm text-[#E9F3EF]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F5D487]" />
                {lang === 'bn' ? 'বিকাশ ও নগদ পেমেন্ট' : 'bKash & Nagad Supported'}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F5D487]" />
                {lang === 'bn' ? 'অনলাইন PDF রিডার + ডাউনলোড' : 'Online PDF Reader + Downloads'}
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F5D487]" />
                {lang === 'bn' ? 'অডিওবুক ও পডকাস্ট আনলিমিটেড' : 'Unlimited Audiobooks & Podcasts'}
              </span>
            </div>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-center gap-3">
            <div className="bg-white/10 backdrop-blur-xs rounded-xl p-5 border border-white/15 w-full sm:w-auto lg:w-full text-center">
              <p className="text-xs text-[#D7E6DF] uppercase tracking-wider">
                {lang === 'bn' ? 'মাসিক পাঠক পাস' : 'Monthly Reader Pass'}
              </p>
              <p className="font-editorial text-4xl font-bold text-[#F5D487] my-1">
                {formatBDT(monthlyPrice, lang)}
                <span className="text-sm font-normal text-white/80"> {t.subscription.perMonth}</span>
              </p>
              <Link
                href="/pricing"
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FAF7F2] text-[#1B4D3E] font-bold text-sm hover:bg-white transition-colors"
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
