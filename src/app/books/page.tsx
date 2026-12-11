import React from 'react';
import { prisma } from '@/lib/prisma';
import { BooksCatalogClient } from '@/components/BooksCatalogClient';

export const dynamic = 'force-dynamic';

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; type?: string }>;
}) {
  const params = await searchParams;
  const [books, categories] = await Promise.all([
    prisma.book.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      select: { id: true, name: true, nameBn: true, slug: true },
    }),
  ]);

  return (
    <BooksCatalogClient
      initialBooks={books}
      categories={categories}
      initialQuery={params.q || ''}
      initialCategory={params.category || ''}
      initialType={params.type || ''}
    />
  );
}
