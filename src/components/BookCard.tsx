'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Crown, Eye, FileText } from 'lucide-react';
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
    <article className="paper-card paper-card-hover rounded-xl overflow-hidden flex flex-col group">
      <Link href={`/book/${book.slug}`} className="relative block aspect-[3/4] bg-[#EAE2D6] overflow-hidden">
        <img
          src={book.coverImage || '/covers/cover-novel-river.jpg'}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

        {/* Access Badge */}
        <div className="absolute top-3 left-3">
          {book.bookType === 'FREE' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B4D3E] text-white text-[11px] font-semibold shadow-sm">
              {t.sections.free}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E1915]/90 text-[#F5D487] text-[11px] font-semibold shadow-sm">
              <Crown className="w-3 h-3" />
              {t.sections.premium}
            </span>
          )}
        </div>

        {/* Category pill at bottom left */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-white/95">
          <span className="bg-black/45 backdrop-blur-xs px-2 py-0.5 rounded truncate max-w-[70%]">
            {category}
          </span>
          <span className="flex items-center gap-1 bg-black/45 backdrop-blur-xs px-2 py-0.5 rounded shrink-0">
            <FileText className="w-3 h-3" />
            {toBnNumber(book.pageCount, lang)}
          </span>
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <Link
            href={`/book/${book.slug}`}
            className="font-editorial text-base font-bold text-[#1E1915] hover:text-[#9E3A24] transition-colors line-clamp-2 leading-snug"
          >
            {title}
          </Link>
          <p className="text-xs text-[#5C534A] mt-1 truncate">{author}</p>
        </div>

        <div className="flex items-center justify-between pt-2.5 border-t border-[#EFE8DC]">
          <span className="inline-flex items-center gap-1 text-[11px] text-[#84796D]">
            <Eye className="w-3.5 h-3.5" />
            {toBnNumber(book.viewsCount, lang)}
          </span>
          <Link
            href={`/reader/${book.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E3A24] hover:text-[#7F2D1B] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {t.sections.readNow}
          </Link>
        </div>
      </div>
    </article>
  );
}
