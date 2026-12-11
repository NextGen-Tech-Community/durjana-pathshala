import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, checkUserBookAccess } from '@/lib/auth';
import { PdfReaderClient } from '@/components/PdfReaderClient';

export const dynamic = 'force-dynamic';

export default async function ReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { bookId } = await params;
  const query = await searchParams;

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: { author: { select: { name: true, nameBn: true } } },
  });

  if (!book) notFound();

  const user = await getCurrentUser();
  const access = await checkUserBookAccess(user?.id, book, user?.role);

  const [progress, bookmarks, notes] = user
    ? await Promise.all([
        prisma.readingProgress.findUnique({
          where: { userId_bookId: { userId: user.id, bookId: book.id } },
        }),
        prisma.bookmark.findMany({
          where: { userId: user.id, bookId: book.id },
          orderBy: { pageNumber: 'asc' },
          select: { id: true, pageNumber: true, title: true },
        }),
        prisma.readingNote.findMany({
          where: { userId: user.id, bookId: book.id },
          orderBy: { createdAt: 'desc' },
          select: { id: true, pageNumber: true, note: true, createdAt: true },
        }),
      ])
    : [null, [], []];

  const requestedMode =
    query.mode?.toLowerCase() === 'listen'
      ? 'LISTEN'
      : query.mode?.toLowerCase() === 'read'
        ? 'READ'
        : progress?.lastMode === 'LISTEN'
          ? 'LISTEN'
          : 'READ';

  return (
    <PdfReaderClient
      book={{
        id: book.id,
        title: book.title,
        titleBn: book.titleBn,
        slug: book.slug,
        bookType: book.bookType,
        pageCount: book.pageCount,
        authorName: book.author.name,
        authorNameBn: book.author.nameBn,
        language: book.language,
      }}
      access={access}
      initialPage={progress?.currentPage || 1}
      initialMode={requestedMode}
      hasDbProgress={Boolean(progress)}
      initialBookmarks={bookmarks}
      initialNotes={notes.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() }))}
    />
  );
}
