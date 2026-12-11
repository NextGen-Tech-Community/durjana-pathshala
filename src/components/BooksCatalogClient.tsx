'use client';

import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, LayoutGrid, List, BookOpen, Crown } from 'lucide-react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { BookCard, BookCardItem } from './BookCard';
import { toBnNumber } from '@/lib/utils';

interface BooksCatalogClientProps {
  initialBooks: BookCardItem[];
  categories: { id: string; name: string; nameBn: string; slug: string }[];
  initialQuery?: string;
  initialCategory?: string;
  initialType?: string;
}

export function BooksCatalogClient({
  initialBooks,
  categories,
  initialQuery = '',
  initialCategory = '',
  initialType = '',
}: BooksCatalogClientProps) {
  const { lang, t } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [type, setType] = useState(initialType);
  const [sort, setSort] = useState<'latest' | 'popular' | 'title'>('latest');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialBooks
      .filter((b) => {
        if (category && b.category.slug !== category) return false;
        if (type && b.bookType !== type) return false;
        if (q) {
          const hay = `${b.title} ${b.titleBn} ${b.author.name} ${b.author.nameBn} ${b.category.name} ${b.category.nameBn}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'popular') return b.viewsCount - a.viewsCount;
        if (sort === 'title') return a.title.localeCompare(b.title);
        return 0;
      });
  }, [initialBooks, query, category, type, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div>
          <h1 className="font-editorial text-3xl font-bold text-[#1E1915]">
            {type === 'FREE'
              ? t.sections.freeBooks
              : type === 'PREMIUM'
                ? (lang === 'bn' ? 'প্রিমিয়াম বইসমূহ' : 'Premium Books')
                : t.nav.books}
          </h1>
          <p className="text-sm text-[#5C534A] mt-1">
            {lang === 'bn'
              ? `মোট ${toBnNumber(filtered.length, 'bn')}টি বই পাওয়া গেছে`
              : `${filtered.length} books available`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setView('grid')}
            className={`p-2 rounded-lg border cursor-pointer ${
              view === 'grid' ? 'bg-[#1E1915] text-white border-[#1E1915]' : 'bg-white border-[#DDD3C4] text-[#5C534A]'
            }`}
            aria-label="Grid view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={`p-2 rounded-lg border cursor-pointer ${
              view === 'list' ? 'bg-[#1E1915] text-white border-[#1E1915]' : 'bg-white border-[#DDD3C4] text-[#5C534A]'
            }`}
            aria-label="List view"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="paper-card rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#84796D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="w-full pl-10 pr-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
          >
            <option value="">{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {pickLang(lang, c.name, c.nameBn)}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
          >
            <option value="">{lang === 'bn' ? 'সব ধরন' : 'All Types'}</option>
            <option value="FREE">{t.sections.free}</option>
            <option value="PREMIUM">{t.sections.premium}</option>
          </select>
        </div>

        <div className="md:col-span-2 flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-[#84796D] shrink-0" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'latest' | 'popular' | 'title')}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
          >
            <option value="latest">{lang === 'bn' ? 'সর্বশেষ' : 'Latest'}</option>
            <option value="popular">{lang === 'bn' ? 'জনপ্রিয়' : 'Most Read'}</option>
            <option value="title">{lang === 'bn' ? 'নাম অনুযায়ী' : 'Title A-Z'}</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="paper-card rounded-2xl p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#9E3A24] mx-auto opacity-70" />
          <h3 className="font-editorial text-xl font-bold">
            {lang === 'bn' ? 'কোনো বই পাওয়া যায়নি' : 'No matching books found'}
          </h3>
          <p className="text-sm text-[#5C534A]">
            {lang === 'bn'
              ? 'অন্য কিওয়ার্ড দিয়ে খুঁজুন অথবা নতুন বইয়ের অনুরোধ জানান।'
              : 'Try another filter or request this book to be uploaded.'}
          </p>
          <Link
            href="/book-request"
            className="inline-block mt-2 px-5 py-2.5 rounded-lg bg-[#9E3A24] text-white text-sm font-semibold"
          >
            {t.nav.requestBook}
          </Link>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filtered.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((book) => (
            <div key={book.id} className="paper-card rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <img
                src={book.coverImage}
                alt={pickLang(lang, book.title, book.titleBn)}
                className="w-20 h-28 rounded-lg object-cover shrink-0 border border-[#E5DDD0]"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  {book.bookType === 'FREE' ? (
                    <span className="px-2 py-0.5 rounded bg-[#E9F3EF] text-[#1B4D3E] text-xs font-semibold">
                      {t.sections.free}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FBF4E4] text-[#A67C2E] text-xs font-semibold">
                      <Crown className="w-3 h-3" /> {t.sections.premium}
                    </span>
                  )}
                  <span className="text-xs text-[#7D7267]">
                    {pickLang(lang, book.category.name, book.category.nameBn)}
                  </span>
                </div>
                <Link
                  href={`/book/${book.slug}`}
                  className="font-editorial text-lg font-bold text-[#1E1915] hover:text-[#9E3A24] block"
                >
                  {pickLang(lang, book.title, book.titleBn)}
                </Link>
                <p className="text-sm text-[#5C534A]">
                  {pickLang(lang, book.author.name, book.author.nameBn)} · {toBnNumber(book.pageCount, lang)} {t.sections.pages}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link
                  href={`/book/${book.slug}`}
                  className="px-4 py-2 rounded-lg border border-[#DDD3C4] text-sm font-medium hover:bg-[#F2ECE1]"
                >
                  {t.sections.details}
                </Link>
                <Link
                  href={`/reader/${book.id}`}
                  className="px-4 py-2 rounded-lg bg-[#9E3A24] text-white text-sm font-semibold hover:bg-[#7F2D1B]"
                >
                  {t.sections.readNow}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
