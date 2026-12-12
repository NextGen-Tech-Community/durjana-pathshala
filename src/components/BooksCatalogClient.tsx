'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { toBnNumber } from '@/lib/utils';
import { BookCard, BookCardItem } from './BookCard';

interface CategoryFacet {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  bookCount: number;
  subcategories: { name: string; count: number }[];
}

interface AuthorFacet {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  bookCount: number;
}

interface BooksCatalogClientProps {
  initialBooks: BookCardItem[];
  initialTotal: number;
  initialPage: number;
  pageSize: number;
  categories: CategoryFacet[];
  topAuthors: AuthorFacet[];
  initialQuery: string;
  initialCategory: string;
  initialSubcategory: string;
  initialAuthor: string;
  initialLanguage: string;
  initialType: string;
  initialSort: string;
}

export function BooksCatalogClient({
  initialBooks,
  initialTotal,
  initialPage,
  pageSize,
  categories,
  topAuthors,
  initialQuery,
  initialCategory,
  initialSubcategory,
  initialAuthor,
  initialLanguage,
  initialType,
  initialSort,
}: BooksCatalogClientProps) {
  const { lang } = useApp();

  const [books, setBooks] = useState<BookCardItem[]>(initialBooks);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const [author, setAuthor] = useState(initialAuthor);
  const [language, setLanguage] = useState(initialLanguage);
  const [type, setType] = useState(initialType);
  const [sort, setSort] = useState(initialSort);

  const [expandedCat, setExpandedCat] = useState<string>(initialCategory || categories[0]?.slug || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isFirstRender = useRef(true);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Debounce search input (320ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 320);
    return () => clearTimeout(t);
  }, [query]);

  // Fetch fast paginated results from /api/v1/books whenever any filter or page changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (category) params.set('category', category);
    if (subcategory) params.set('subcategory', subcategory);
    if (author) params.set('author', author);
    if (language) params.set('language', language);
    if (type) params.set('type', type);
    if (sort && sort !== 'latest') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));
    params.set('limit', String(pageSize));

    // Sync clean URL without full page reload
    const urlStr = params.toString().replace(/&?limit=\d+/, '').replace(/^&/, '');
    window.history.replaceState(null, '', urlStr ? `/books?${urlStr}` : '/books');

    setLoading(true);
    fetch(`/api/v1/books?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.books)) {
          setBooks(json.books);
          setTotal(json.pagination?.total ?? json.books.length);
        }
      })
      .catch(() => {
        // ignore aborted fetch
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [debouncedQuery, category, subcategory, author, language, type, sort, page, pageSize]);

  const selectCategory = (slug: string) => {
    setCategory(slug);
    setSubcategory('');
    setPage(1);
    if (slug) setExpandedCat(slug);
  };

  const selectSubcategory = (catSlug: string, subName: string) => {
    setCategory(catSlug);
    setSubcategory(subName);
    setPage(1);
    setMobileFiltersOpen(false);
  };

  const clearAllFilters = () => {
    setQuery('');
    setDebouncedQuery('');
    setCategory('');
    setSubcategory('');
    setAuthor('');
    setLanguage('');
    setType('');
    setSort('latest');
    setPage(1);
  };

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const activeAuthorObj = topAuthors.find((a) => a.slug === author);
  const hasAnyFilter = Boolean(debouncedQuery || category || subcategory || author || language || type);

  const SidebarContent = (
    <div className="space-y-6">
      {/* 1. Categories & Subcategories (Rokomari Style) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
            {lang === 'bn' ? 'ক্যাটাগরি ও সাব-ক্যাটাগরি' : 'Categories & Subcategories'}
          </h3>
          {category && (
            <button
              type="button"
              onClick={() => selectCategory('')}
              className="text-[11px] font-semibold text-[#174236] hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'সব' : 'All'}
            </button>
          )}
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => selectCategory('')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              !category ? 'bg-[#174236] text-white' : 'text-[#3A3935] hover:bg-[#ECEAE2]'
            }`}
          >
            <span>{lang === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}</span>
          </button>

          {categories.map((cat) => {
            const isSelected = category === cat.slug;
            const isExpanded = expandedCat === cat.slug;
            return (
              <div key={cat.id} className="rounded-xl overflow-hidden">
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => selectCategory(cat.slug)}
                    className={`flex-1 flex items-center justify-between px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer rounded-l-xl ${
                      isSelected && !subcategory
                        ? 'bg-[#174236] text-white'
                        : isSelected
                          ? 'bg-[#E7F0EC] text-[#174236]'
                          : 'text-[#3A3935] hover:bg-[#ECEAE2]'
                    }`}
                  >
                    <span className="truncate">{pickLang(lang, cat.name, cat.nameBn)}</span>
                    <span className="text-[10px] opacity-70 ml-1 shrink-0">
                      {toBnNumber(cat.bookCount, lang)}
                    </span>
                  </button>
                  {cat.subcategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedCat(isExpanded ? '' : cat.slug)}
                      aria-label="Toggle subcategories"
                      className={`p-2 rounded-r-xl transition-colors cursor-pointer ${
                        isSelected && !subcategory
                          ? 'bg-[#174236] text-white'
                          : 'text-[#6B6860] hover:bg-[#ECEAE2]'
                      }`}
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                  )}
                </div>

                {/* Subcategory List */}
                {isExpanded && cat.subcategories.length > 0 && (
                  <div className="pl-3 pr-1 py-1.5 space-y-0.5 border-l-2 border-[#E2DFD6] ml-3 mt-1 max-h-56 overflow-auto">
                    {cat.subcategories.map((sub) => {
                      const subActive = isSelected && subcategory === sub.name;
                      return (
                        <button
                          key={sub.name}
                          type="button"
                          onClick={() => selectSubcategory(cat.slug, sub.name)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[11px] transition-colors cursor-pointer ${
                            subActive
                              ? 'bg-[#141413] text-white font-semibold'
                              : 'text-[#5A5852] hover:bg-[#ECEAE2] hover:text-[#141413]'
                          }`}
                        >
                          <span className="line-clamp-1">{sub.name}</span>
                          <span className="text-[10px] opacity-65 shrink-0">
                            {toBnNumber(sub.count, lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Language Filter */}
      <div className="space-y-2 pt-4 border-t border-[#E6E3DB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
          {lang === 'bn' ? 'ভাষা' : 'Language'}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: '', label: lang === 'bn' ? 'সব' : 'All' },
            { id: 'bn', label: 'বাংলা' },
            { id: 'en', label: 'English' },
            { id: 'ar', label: 'العربية' },
            { id: 'mixed', label: lang === 'bn' ? 'মিশ্র' : 'Mixed' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setLanguage(opt.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                language === opt.id
                  ? 'bg-[#141413] text-white border-[#141413]'
                  : 'bg-white text-[#52504A] border-[#DDDAD0] hover:border-[#141413]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Access Type Filter */}
      <div className="space-y-2 pt-4 border-t border-[#E6E3DB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
          {lang === 'bn' ? 'বইয়ের ধরন' : 'Access Type'}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: '', label: lang === 'bn' ? 'সব বই' : 'All Books' },
            { id: 'FREE', label: lang === 'bn' ? 'ফ্রি বই' : 'Free PDF' },
            { id: 'PREMIUM', label: lang === 'bn' ? 'প্রিমিয়াম (৳২০)' : 'Premium' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setType(opt.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                type === opt.id
                  ? 'bg-[#174236] text-white border-[#174236]'
                  : 'bg-white text-[#52504A] border-[#DDDAD0] hover:border-[#174236]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Popular Authors */}
      {topAuthors.length > 0 && (
        <div className="space-y-2 pt-4 border-t border-[#E6E3DB]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
              {lang === 'bn' ? 'জনপ্রিয় লেখক' : 'Popular Authors'}
            </h3>
            {author && (
              <button
                type="button"
                onClick={() => {
                  setAuthor('');
                  setPage(1);
                }}
                className="text-[11px] font-semibold text-[#174236] hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'সব' : 'Clear'}
              </button>
            )}
          </div>
          <div className="space-y-1 max-h-60 overflow-auto pr-1">
            {topAuthors.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setAuthor(author === a.slug ? '' : a.slug);
                  setPage(1);
                  setMobileFiltersOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                  author === a.slug
                    ? 'bg-[#141413] text-white font-semibold'
                    : 'text-[#4A4842] hover:bg-[#ECEAE2]'
                }`}
              >
                <span className="truncate">{pickLang(lang, a.name, a.nameBn)}</span>
                <span className="text-[10px] opacity-65 shrink-0">{toBnNumber(a.bookCount, lang)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Search + Sort Bar */}
      <div className="paper-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141413]">
              {activeCategoryObj
                ? pickLang(lang, activeCategoryObj.name, activeCategoryObj.nameBn)
                : lang === 'bn'
                  ? 'ডিজিটাল ই-বুক স্টোর'
                  : 'Digital eBook Store'}
            </h1>
            <p className="text-xs text-[#6B6860] mt-0.5">
              {loading ? (
                <span className="inline-flex items-center gap-1.5 text-[#174236] font-semibold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {lang === 'bn' ? 'বই খোঁজা হচ্ছে...' : 'Loading books...'}
                </span>
              ) : lang === 'bn' ? (
                `মোট ${toBnNumber(total, 'bn')}টি বই পাওয়া গেছে · পৃষ্ঠা ${toBnNumber(page, 'bn')}/${toBnNumber(totalPages, 'bn')}`
              ) : (
                `${total.toLocaleString()} books found · Page ${page} of ${totalPages}`
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'ক্যাটাগরি ও ফিল্টার' : 'Filters'}
          </button>
        </div>

        {/* Search + Sort Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C8982] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                lang === 'bn'
                  ? 'বইয়ের নাম, লেখক বা বিষয় লিখে খুঁজুন (যেমন: হুমায়ূন আহমেদ, কুরআন, উপন্যাস)...'
                  : 'Search by book title, author, or subject...'
              }
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm text-[#141413] placeholder:text-[#99968E] focus:outline-none focus:border-[#174236]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8982] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#DDDAD0] text-xs font-semibold text-[#141413] shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#174236]" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="latest">{lang === 'bn' ? 'নতুন আগে' : 'Latest First'}</option>
              <option value="popular">{lang === 'bn' ? 'জনপ্রিয়' : 'Most Popular'}</option>
              <option value="downloads">{lang === 'bn' ? 'সর্বাধিক ডাউনলোড' : 'Most Downloaded'}</option>
              <option value="title">{lang === 'bn' ? 'নাম অনুযায়ী (A-Z)' : 'Title (A-Z)'}</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasAnyFilter && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeCategoryObj && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7F0EC] text-[#174236] text-xs font-semibold">
                {pickLang(lang, activeCategoryObj.name, activeCategoryObj.nameBn)}
                <button type="button" onClick={() => selectCategory('')} className="cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {subcategory && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141413] text-white text-xs font-semibold">
                {subcategory}
                <button
                  type="button"
                  onClick={() => {
                    setSubcategory('');
                    setPage(1);
                  }}
                  className="cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {activeAuthorObj && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5EDD8] text-[#7D5B1C] text-xs font-semibold">
                {pickLang(lang, activeAuthorObj.name, activeAuthorObj.nameBn)}
                <button
                  type="button"
                  onClick={() => {
                    setAuthor('');
                    setPage(1);
                  }}
                  className="cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-red-700 hover:underline ml-1 cursor-pointer"
            >
              {lang === 'bn' ? 'সব ফিল্টার মুছুন' : 'Clear all'}
            </button>
          </div>
        )}
      </div>

      {/* Main Rokomari-Style 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 paper-card rounded-2xl p-4 sticky top-20">
          {SidebarContent}
        </aside>

        {/* Mobile Collapsible Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="lg:hidden paper-card rounded-2xl p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E6E3DB]">
              <span className="font-bold text-sm">{lang === 'bn' ? 'ফিল্টার ও ক্যাটাগরি' : 'Filters'}</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            {SidebarContent}
          </div>
        )}

        {/* Paginated Book Grid */}
        <div className="lg:col-span-9 space-y-8 relative">
          {loading && (
            <div className="absolute inset-0 z-10 bg-[#F8F7F4]/65 backdrop-blur-[1px] rounded-2xl flex items-start justify-center pt-20">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold shadow-lg">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D8B46A]" />
                {lang === 'bn' ? 'বই লোড হচ্ছে...' : 'Loading books...'}
              </div>
            </div>
          )}

          {books.length === 0 && !loading ? (
            <div className="paper-card rounded-2xl p-12 text-center space-y-3">
              <p className="font-editorial text-xl font-bold text-[#141413]">
                {lang === 'bn' ? 'কোনো বই পাওয়া যায়নি' : 'No matching books found'}
              </p>
              <p className="text-xs text-[#6B6860]">
                {lang === 'bn'
                  ? 'অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা ফিল্টার পরিবর্তন করুন।'
                  : 'Try another search keyword or clear your filters.'}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-5 py-2 rounded-full bg-[#174236] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'bn' ? 'সব বই দেখুন' : 'Reset Filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-5 gap-y-8">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}

          {/* Crisp Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-[#DDDAD0] text-xs font-semibold text-[#141413] hover:bg-[#ECEAE2] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {lang === 'bn' ? 'আগের পৃষ্ঠা' : 'Prev'}
              </button>

              <span className="px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-mono font-bold">
                {lang === 'bn'
                  ? `পৃষ্ঠা ${toBnNumber(page, 'bn')} / ${toBnNumber(totalPages, 'bn')}`
                  : `Page ${page} / ${totalPages}`}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-[#DDDAD0] text-xs font-semibold text-[#141413] hover:bg-[#ECEAE2] disabled:opacity-40 cursor-pointer"
              >
                {lang === 'bn' ? 'পরের পৃষ্ঠা' : 'Next'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
