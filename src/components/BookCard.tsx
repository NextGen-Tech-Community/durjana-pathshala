'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Crown, Headphones } from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { toBnNumber } from '@/lib/utils';

export interface BookCardItem {
  id: string;
  title: string;
  titleBn: string;
  slug: string;
  coverImage: string;
  bookType: 'FREE' | 'PREMIUM';
  pageCount: number;
  viewsCount: number;
  author: { name: string; nameBn: string };
  category: { name: string; nameBn: string; slug: string };
}

export function BookCard({ book }: { book: BookCardItem }) {
  const { lang, t } = useApp();
  const title = pickLang(lang, book.title, book.titleBn);
  const author = pickLang(lang, book.author.name, book.author.nameBn);
  const category = pickLang(lang, book.category.name, book.category.nameBn);

  return (
    <article className="group flex flex-col">
      {/* Tactile 3D Book Cover (Apple Books / Kindle Store inspired — clean, unclipped art) */}
      <div className="relative">
        <Link href={`/book/${book.slug}`} className="block aspect-[2/3] book-cover-3d overflow-hidden bg-[#E8E5DD]">
          <img
            src={book.coverImage || '/covers/cover-poetry-bengal.svg'}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fallback) {
                img.dataset.fallback = '1';
                img.src = '/covers/cover-poetry-bengal.svg';
              }
            }}
            className="w-full h-full object-cover"
          />

          {/* Subtle corner badge */}
          <div className="absolute top-2.5 left-2.5">
            {book.bookType === 'FREE' ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-md text-[#174236] text-[10px] font-bold tracking-wide shadow-xs">
                {t.sections.free}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#141413]/88 backdrop-blur-md text-[#E6C77E] text-[10px] font-bold tracking-wide shadow-xs">
                <Crown className="w-2.5 h-2.5" />
                PRO
              </span>
            )}
          </div>
        </Link>

        {/* Floating Quick Read + Listen Dock on Hover */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <Link
            href={`/reader/${book.id}?mode=read`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#141413]/92 backdrop-blur-md text-white text-[11px] font-semibold hover:bg-[#174236] transition-colors shadow-lg"
          >
            <BookOpen className="w-3 h-3" />
            {lang === 'bn' ? 'পড়ুন' : 'Read'}
          </Link>
          <Link
            href={`/reader/${book.id}?mode=listen`}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-white/95 backdrop-blur-md text-[#141413] text-[11px] font-semibold hover:bg-[#174236] hover:text-white transition-colors shadow-lg"
            title={lang === 'bn' ? 'শুনুন (অডিও সিঙ্ক)' : 'Listen (Page Sync)'}
          >
            <Headphones className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Clean Minimal Metadata Below Cover */}
      <div className="pt-3.5 flex flex-col flex-1 justify-between space-y-1">
        <div>
          <p className="text-[11px] text-[#7D7A72] font-medium truncate">
            {category} · {toBnNumber(book.pageCount, lang)} {t.sections.pages}
          </p>
          <Link
            href={`/book/${book.slug}`}
            className="mt-0.5 font-editorial text-[15px] font-bold text-[#141413] group-hover:text-[#174236] transition-colors line-clamp-2 leading-snug block"
          >
            {title}
          </Link>
          <p className="text-xs text-[#6B6860] mt-0.5 truncate">{author}</p>
        </div>
      </div>
    </article>
  );
}
