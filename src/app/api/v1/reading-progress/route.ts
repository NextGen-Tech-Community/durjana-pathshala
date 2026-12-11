import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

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
    const completedAt = progressPercent >= 100 ? new Date() : null;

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
        ...(completedAt ? { completedAt } : {}),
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

    return NextResponse.json({ progress });
  } catch (err) {
    console.error('Reading progress error:', err);
    return NextResponse.json({ error: 'Failed to save progress' }, { status: 500 });
  }
}
