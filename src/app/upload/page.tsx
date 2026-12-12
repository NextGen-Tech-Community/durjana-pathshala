import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { QuickUploadClient } from '@/components/QuickUploadClient';

export const dynamic = 'force-dynamic';

export default async function UploadPage() {
  const user = await getCurrentUser();

  const [myUploads, categories] = await Promise.all([
    user
      ? prisma.book.findMany({
          where: { createdById: user.id },
          orderBy: { createdAt: 'desc' },
          take: 12,
          select: {
            id: true,
            slug: true,
            title: true,
            titleBn: true,
            pageCount: true,
            language: true,
            bookType: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
    prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      select: { id: true, name: true, nameBn: true },
    }),
  ]);

  const progressRows =
    user && myUploads.length > 0
      ? await prisma.readingProgress.findMany({
          where: { userId: user.id, bookId: { in: myUploads.map((b) => b.id) } },
          select: { bookId: true, currentPage: true, lastMode: true },
        })
      : [];

  const progressMap = new Map(progressRows.map((p) => [p.bookId, p]));

  return (
    <QuickUploadClient
      categories={categories}
      initialUploads={myUploads.map((b) => {
        const prog = progressMap.get(b.id);
        return {
          ...b,
          createdAt: b.createdAt.toISOString(),
          currentPage: prog?.currentPage || 1,
          lastMode: (prog?.lastMode as 'READ' | 'LISTEN') || 'READ',
        };
      })}
    />
  );
}
