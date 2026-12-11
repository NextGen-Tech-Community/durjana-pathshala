import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { HomeClient } from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();

  const [
    categories,
    featuredBooks,
    freeBooks,
    premiumBooks,
    audiobooks,
    podcasts,
    monthlyPlan,
    totalBooks,
    totalAudiobooks,
    totalPodcasts,
    continueReading,
  ] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      take: 6,
      include: { _count: { select: { books: true, audiobooks: true, podcasts: true } } },
    }),
    prisma.book.findMany({
      where: { status: 'PUBLISHED', isFeatured: true },
      include: {
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.book.findMany({
      where: { status: 'PUBLISHED', bookType: 'FREE' },
      include: {
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.book.findMany({
      where: { status: 'PUBLISHED', bookType: 'PREMIUM' },
      include: {
        author: { select: { name: true, nameBn: true } },
        category: { select: { name: true, nameBn: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    prisma.audiobook.findMany({
      where: { status: 'PUBLISHED' },
      include: { _count: { select: { chapters: true } } },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.podcast.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        speaker: { select: { name: true, nameBn: true } },
        _count: { select: { episodes: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.subscriptionPlan.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.book.count({ where: { status: 'PUBLISHED' } }),
    prisma.audiobook.count({ where: { status: 'PUBLISHED' } }),
    prisma.podcast.count({ where: { status: 'PUBLISHED' } }),
    user
      ? prisma.readingProgress.findMany({
          where: { userId: user.id },
          include: {
            book: {
              select: {
                title: true,
                titleBn: true,
                slug: true,
                coverImage: true,
                author: { select: { name: true, nameBn: true } },
              },
            },
          },
          orderBy: { lastReadAt: 'desc' },
          take: 3,
        })
      : Promise.resolve([]),
  ]);

  return (
    <HomeClient
      categories={categories}
      featuredBooks={featuredBooks}
      freeBooks={freeBooks}
      premiumBooks={premiumBooks}
      audiobooks={audiobooks}
      podcasts={podcasts}
      continueReading={continueReading.map((r) => ({
        bookId: r.bookId,
        currentPage: r.currentPage,
        totalPages: r.totalPages,
        progressPercent: r.progressPercent,
        lastMode: r.lastMode,
        book: r.book,
      }))}
      monthlyPrice={monthlyPlan ? Number(monthlyPlan.price) : 20}
      counts={{ books: totalBooks, audiobooks: totalAudiobooks, podcasts: totalPodcasts }}
    />
  );
}
