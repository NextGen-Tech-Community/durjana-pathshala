import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

const AUTHOR_PER_1000_VIEWS_BDT = 50; // ৳50 per 1,000 qualified 50% reads (= ৳0.05/read)
const READER_PER_10_BOOKS_BDT = 50; // ৳50 per 10 completed books (= ৳5.00/book)

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ progress: null, history: [] });

  const url = new URL(req.url);
  const bookId = url.searchParams.get('bookId');

  if (bookId) {
    const progress = await prisma.readingProgress.findUnique({
      where: { userId_bookId: { userId: user.id, bookId } },
    });
    return NextResponse.json({ progress });
  }

  const history = await prisma.readingProgress.findMany({
    where: { userId: user.id },
    include: {
      book: {
        include: {
          author: { select: { name: true, nameBn: true } },
          category: { select: { name: true, nameBn: true, slug: true } },
        },
      },
    },
    orderBy: { lastReadAt: 'desc' },
  });

  return NextResponse.json({ history });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // Support both fetch(application/json) and navigator.sendBeacon(text/plain) on tab close
    const raw = await req.text();
    const body = raw ? JSON.parse(raw) : {};

    const bookId = String(body.bookId || '');
    const currentPage = Math.max(1, Number(body.currentPage || 1));
    const totalPages = Math.max(1, Number(body.totalPages || 1));
    const addSeconds = Math.max(0, Math.min(3600, Number(body.addSeconds || 0)));
    const lastMode = body.lastMode === 'LISTEN' ? 'LISTEN' : 'READ';
    const audioOffsetSeconds = Math.max(0, Math.floor(Number(body.audioOffsetSeconds || 0)));

    if (!bookId) return NextResponse.json({ error: 'bookId required' }, { status: 400 });

    const progressPercent = Math.min(100, Math.round((currentPage / totalPages) * 100));
    const isCompleted = progressPercent >= 95 || (totalPages >= 2 && currentPage >= totalPages);
    const completedAt = isCompleted ? new Date() : null;

    const existing = await prisma.readingProgress.findUnique({
      where: { userId_bookId: { userId: user.id, bookId } },
    });

    const progress = await prisma.readingProgress.upsert({
      where: { userId_bookId: { userId: user.id, bookId } },
      update: {
        currentPage,
        totalPages,
        progressPercent,
        lastMode,
        audioOffsetSeconds,
        readingSeconds: (existing?.readingSeconds || 0) + addSeconds,
        lastReadAt: new Date(),
        ...(completedAt && !existing?.completedAt ? { completedAt } : {}),
      },
      create: {
        userId: user.id,
        bookId,
        currentPage,
        totalPages,
        progressPercent,
        lastMode,
        audioOffsetSeconds,
        readingSeconds: addSeconds,
        completedAt,
      },
    });

    let rewardNotice: string | null = null;

    // 1. Author / Copyright Owner Earning: ৳50 per 1,000 qualified reads at >=50% of book (৳0.05/read)
    if (progressPercent >= 50 && !progress.qualifiedViewCredited) {
      const book = await prisma.book.findUnique({
        where: { id: bookId },
        select: { id: true, title: true, titleBn: true, createdById: true, copyrightOwnerId: true },
      });
      if (book) {
        const perViewAmount = Number((AUTHOR_PER_1000_VIEWS_BDT / 1000).toFixed(2)); // 0.05
        const earnerId = book.copyrightOwnerId || book.createdById;

        await prisma.$transaction(async (tx) => {
          await tx.readingProgress.update({
            where: { id: progress.id },
            data: { qualifiedViewCredited: true },
          });
          await tx.book.update({
            where: { id: book.id },
            data: { qualifiedViewsCount: { increment: 1 } },
          });
          if (earnerId && earnerId !== user.id) {
            await tx.user.update({
              where: { id: earnerId },
              data: {
                walletBalance: { increment: perViewAmount },
                totalEarned: { increment: perViewAmount },
              },
            });
            await tx.walletTransaction.create({
              data: {
                userId: earnerId,
                bookId: book.id,
                type: 'AUTHOR_VIEW_50PCT',
                amount: perViewAmount,
                description: `50%+ Read Earning: ${book.titleBn || book.title} (৳50 / 1,000 reads)`,
              },
            });
          }
        });
      }
    }

    // 2. Reader Completion Reward: 10 full completed books = ৳50 (৳5.00 per completed book)
    if (isCompleted && !progress.completionRewardCredited) {
      const book = await prisma.book.findUnique({
        where: { id: bookId },
        select: { id: true, title: true, titleBn: true },
      });
      if (book) {
        const perBookReward = Number((READER_PER_10_BOOKS_BDT / 10).toFixed(2)); // 5.00
        await prisma.$transaction(async (tx) => {
          await tx.readingProgress.update({
            where: { id: progress.id },
            data: {
              completionRewardCredited: true,
              completedAt: progress.completedAt || new Date(),
            },
          });
          await tx.user.update({
            where: { id: user.id },
            data: {
              completedBooksCount: { increment: 1 },
              walletBalance: { increment: perBookReward },
              totalEarned: { increment: perBookReward },
            },
          });
          await tx.walletTransaction.create({
            data: {
              userId: user.id,
              bookId: book.id,
              type: 'READER_BOOK_COMPLETE',
              amount: perBookReward,
              description: `বই সম্পন্ন পুরস্কার: ${book.titleBn || book.title} (১০ বই = ৳৫০)`,
            },
          });
        });
        rewardNotice = `অভিনন্দন! বইটি সম্পন্ন করায় আপনার ওয়ালেটে ৳${perBookReward} যুক্ত হয়েছে (১০টি বই = ৳৫০)।`;
      }
    }

    return NextResponse.json({ progress, rewardNotice });
  } catch (err) {
    console.error('Reading progress error:', err);
    return NextResponse.json({ error: 'Failed to save progress' }, { status: 500 });
  }
}
