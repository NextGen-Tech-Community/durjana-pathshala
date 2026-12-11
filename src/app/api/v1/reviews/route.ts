import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login required to submit a review' }, { status: 401 });

  try {
    const body = await req.json();
    const bookId = String(body.bookId || '');
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const comment = String(body.comment || '').trim();
    if (!bookId || !comment) {
      return NextResponse.json({ error: 'Book ID and review comment are required' }, { status: 400 });
    }

    const review = await prisma.review.upsert({
      where: { userId_bookId: { userId: user.id, bookId } },
      update: { rating, comment, status: 'APPROVED' },
      create: { userId: user.id, bookId, rating, comment, status: 'APPROVED' },
      include: { user: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error('Review POST error:', err);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}
