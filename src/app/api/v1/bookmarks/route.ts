import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ bookmarks: [] });

  const url = new URL(req.url);
  const bookId = url.searchParams.get('bookId');

  const bookmarks = await prisma.bookmark.findMany({
    where: {
      userId: user.id,
      ...(bookId ? { bookId } : {}),
    },
    include: {
      book: { select: { id: true, title: true, titleBn: true, slug: true, coverImage: true } },
    },
    orderBy: [{ pageNumber: 'asc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json({ bookmarks });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  try {
    const body = await req.json();
    const bookId = String(body.bookId || '');
    const pageNumber = Math.max(1, Number(body.pageNumber || 1));
    const title = body.title ? String(body.title).slice(0, 200) : `Page ${pageNumber}`;

    if (!bookId) return NextResponse.json({ error: 'bookId required' }, { status: 400 });

    const existing = await prisma.bookmark.findUnique({
      where: { userId_bookId_pageNumber: { userId: user.id, bookId, pageNumber } },
    });

    if (existing && body.toggle) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ removed: true, pageNumber });
    }

    const bookmark = await prisma.bookmark.upsert({
      where: { userId_bookId_pageNumber: { userId: user.id, bookId, pageNumber } },
      update: { title },
      create: { userId: user.id, bookId, pageNumber, title },
    });

    return NextResponse.json({ bookmark, removed: false });
  } catch (err) {
    console.error('Bookmark error:', err);
    return NextResponse.json({ error: 'Failed to update bookmark' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await req.json();
  await prisma.bookmark.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
