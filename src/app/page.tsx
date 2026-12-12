import React from 'react';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { HomeClient } from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

const BOOK_CARD_SELECT = {
  id: true,
  title: true,
  titleBn: true,
  slug: true,
  coverImage: true,
  bookType: true,
  pageCount: true,
  viewsCount: true,
  downloadsCount: true,
  author: { select: { name: true, nameBn: true } },
  category: { select: { name: true, nameBn: true, slug: true } },
} as const;

const SHELF_SLUGS = [
  'bangla-books',
  'religion-books',
  'education-textbooks',
  'english-books',
] as const;

const getCachedHomeCatalog = unstable_cache(
  async () => {
    const [
      categories,
      featuredBooks,
      categoryShelfBooks,
      audiobooks,
      podcasts,
      monthlyPlan,
      totalBooks,
      totalAudiobooks,
      totalPodcasts,
    ] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        take: 10,
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
          icon: true,
          _count: { select: { books: true, audiobooks: true, podcasts: true } },
        },
      }),
      prisma.book.findMany({
        where: { status: 'PUBLISHED', isFeatured: true },
        select: BOOK_CARD_SELECT,
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      Promise.all(
        SHELF_SLUGS.map(async (slug) => {
          const cat = await prisma.category.findUnique({
            where: { slug },
            select: { id: true, name: true, nameBn: true, slug: true },
          });
          if (!cat) return null;
          const books = await prisma.book.findMany({
            where: { status: 'PUBLISHED', categoryId: cat.id },
            select: BOOK_CARD_SELECT,
            orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
            take: 6,
          });
          return books.length > 0 ? { category: cat, books } : null;
        })
      ),
      prisma.audiobook.findMany({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          title: true,
          titleBn: true,
          slug: true,
          coverImage: true,
          narrator: true,
          narratorBn: true,
          accessType: true,
          _count: { select: { chapters: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      prisma.podcast.findMany({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          title: true,
          titleBn: true,
          slug: true,
          coverImage: true,
          accessType: true,
          speaker: { select: { name: true, nameBn: true } },
          _count: { select: { episodes: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      prisma.subscriptionPlan.findFirst({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { price: true },
      }),
      prisma.book.count({ where: { status: 'PUBLISHED' } }),
      prisma.audiobook.count({ where: { status: 'PUBLISHED' } }),
      prisma.podcast.count({ where: { status: 'PUBLISHED' } }),
    ]);

    return {
      categories,
      featuredBooks,
      categoryShelves: categoryShelfBooks.filter(
        (s): s is NonNullable<typeof s> => s !== null
      ),
      audiobooks,
      podcasts,
      monthlyPrice: monthlyPlan ? Number(monthlyPlan.price) : 20,
      counts: { books: totalBooks, audiobooks: totalAudiobooks, podcasts: totalPodcasts },
    };
  },
  ['home-catalog-v2'],
  { revalidate: 120 }
);

export default async function HomePage() {
  const [catalog, user] = await Promise.all([getCachedHomeCatalog(), getCurrentUser()]);

  const continueReading = user
    ? await prisma.readingProgress.findMany({
        where: { userId: user.id },
        select: {
          bookId: true,
          currentPage: true,
          totalPages: true,
          progressPercent: true,
          lastMode: true,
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
    : [];

  return (
    <HomeClient
      categories={catalog.categories}
      featuredBooks={catalog.featuredBooks}
      categoryShelves={catalog.categoryShelves}
      audiobooks={catalog.audiobooks}
      podcasts={catalog.podcasts}
      continueReading={continueReading}
      monthlyPrice={catalog.monthlyPrice}
      counts={catalog.counts}
    />
  );
}
