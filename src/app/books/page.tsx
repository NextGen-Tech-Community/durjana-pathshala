import React from 'react';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { ContentAccessType, Prisma, PublishStatus } from '@prisma/client';
import { BooksCatalogClient } from '@/components/BooksCatalogClient';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 24;

const getCachedCatalogFacets = unstable_cache(
  async () => {
    const [categories, subGroups, topAuthors] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
          _count: { select: { books: true } },
        },
      }),
      prisma.book.groupBy({
        by: ['categoryId', 'subcategory'],
        where: { status: PublishStatus.PUBLISHED, subcategory: { not: null } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      prisma.author.findMany({
        where: {
          NOT: { name: { in: ['Collected Archive', 'Unknown'] } },
        },
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
          _count: { select: { books: true } },
        },
        orderBy: { books: { _count: 'desc' } },
        take: 18,
      }),
    ]);

    const subMap = new Map<string, { name: string; count: number }[]>();
    for (const g of subGroups) {
      if (!g.subcategory) continue;
      const arr = subMap.get(g.categoryId) || [];
      if (arr.length < 18) {
        arr.push({ name: g.subcategory, count: g._count.id });
        subMap.set(g.categoryId, arr);
      }
    }

    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        nameBn: c.nameBn,
        slug: c.slug,
        bookCount: c._count.books,
        subcategories: subMap.get(c.id) || [],
      })),
      topAuthors: topAuthors
        .filter((a) => a._count.books > 0)
        .map((a) => ({
          id: a.id,
          name: a.name,
          nameBn: a.nameBn,
          slug: a.slug,
          bookCount: a._count.books,
        })),
    };
  },
  ['books-catalog-facets-v1'],
  { revalidate: 300 }
);

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    subcategory?: string;
    author?: string;
    language?: string;
    type?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() || '';
  const category = params.category?.trim() || '';
  const subcategory = params.subcategory?.trim() || '';
  const author = params.author?.trim() || '';
  const language = params.language?.trim() || '';
  const type = params.type === 'FREE' || params.type === 'PREMIUM' ? params.type : '';
  const sort = params.sort || 'latest';
  const page = Math.max(1, Number(params.page || 1));

  const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  const where: Prisma.BookWhereInput = { status: PublishStatus.PUBLISHED };
  if (type) where.bookType = type as ContentAccessType;
  if (category) where.category = isUuid(category) ? { id: category } : { slug: category };
  if (subcategory) where.subcategory = subcategory;
  if (author) where.author = isUuid(author) ? { id: author } : { slug: author };
  if (language && ['bn', 'en', 'ar', 'mixed'].includes(language)) where.language = language;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { titleBn: { contains: q, mode: 'insensitive' } },
      { subcategory: { contains: q, mode: 'insensitive' } },
      { author: { name: { contains: q, mode: 'insensitive' } } },
      { author: { nameBn: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const orderBy: Prisma.BookOrderByWithRelationInput =
    sort === 'popular'
      ? { viewsCount: 'desc' }
      : sort === 'downloads'
        ? { downloadsCount: 'desc' }
        : sort === 'title'
          ? { title: 'asc' }
          : { createdAt: 'desc' };

  const [facets, books, total] = await Promise.all([
    getCachedCatalogFacets(),
    prisma.book.findMany({
      where,
      select: {
        id: true,
        title: true,
        titleBn: true,
        slug: true,
        coverImage: true,
        bookType: true,
        pageCount: true,
        viewsCount: true,
        downloadsCount: true,
        language: true,
        subcategory: true,
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.book.count({ where }),
  ]);

  return (
    <BooksCatalogClient
      initialBooks={books}
      initialTotal={total}
      initialPage={page}
      pageSize={PAGE_SIZE}
      categories={facets.categories}
      topAuthors={facets.topAuthors}
      initialQuery={q}
      initialCategory={category}
      initialSubcategory={subcategory}
      initialAuthor={author}
      initialLanguage={language}
      initialType={type}
      initialSort={sort}
    />
  );
}
