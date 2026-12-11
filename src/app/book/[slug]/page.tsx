import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, checkUserBookAccess } from '@/lib/auth';
import { BookDetailClient } from '@/components/BookDetailClient';

export const dynamic = 'force-dynamic';

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = await prisma.book.findUnique({
    where: { slug },
    include: {
      author: true,
      category: true,
      publisher: true,
      reviews: {
        where: { status: 'APPROVED' },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!book) notFound();

  // Increment view count softly
  await prisma.book.update({
    where: { id: book.id },
    data: { viewsCount: { increment: 1 } },
  });

  const user = await getCurrentUser();
  const [access, fav, savedProgress, related] = await Promise.all([
    checkUserBookAccess(user?.id, book, user?.role),
    user
      ? prisma.favorite.findUnique({ where: { userId_bookId: { userId: user.id, bookId: book.id } } })
      : null,
    user
      ? prisma.readingProgress.findUnique({ where: { userId_bookId: { userId: user.id, bookId: book.id } } })
      : null,
    prisma.book.findMany({
      where: { status: 'PUBLISHED', categoryId: book.categoryId, id: { not: book.id } },
      include: {
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      take: 4,
    }),
  ]);

  return (
    <BookDetailClient
      book={{
        ...book,
        price: Number(book.price),
      }}
      access={access}
      savedProgress={
        savedProgress
          ? {
              currentPage: savedProgress.currentPage,
              totalPages: savedProgress.totalPages,
              progressPercent: savedProgress.progressPercent,
              lastMode: savedProgress.lastMode,
            }
          : null
      }
      initialFavorited={Boolean(fav)}
      initialReviews={book.reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
      relatedBooks={related}
    />
  );
}
