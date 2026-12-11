import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ favorites: [] });

  const favorites = await prisma.favorite.findMany({
    where: { userId: user.id },
    include: {
      book: {
        include: {
          author: { select: { name: true, nameBn: true } },
          category: { select: { name: true, nameBn: true, slug: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({
    favorites: favorites.map((f) => ({ ...f, book: { ...f.book, price: Number(f.book.price) } })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  try {
    const { bookId } = await req.json();
    if (!bookId) return NextResponse.json({ error: 'bookId required' }, { status: 400 });

    const existing = await prisma.favorite.findUnique({
      where: { userId_bookId: { userId: user.id, bookId } },
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ favorited: false });
    }

    await prisma.favorite.create({ data: { userId: user.id, bookId } });
    return NextResponse.json({ favorited: true });
  } catch (err) {
    console.error('Favorites error:', err);
    return NextResponse.json({ error: 'Failed to toggle favorite' }, { status: 500 });
  }
}
