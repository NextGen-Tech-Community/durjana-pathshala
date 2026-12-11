import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notes: [] });

  const url = new URL(req.url);
  const bookId = url.searchParams.get('bookId');

  const notes = await prisma.readingNote.findMany({
    where: { userId: user.id, ...(bookId ? { bookId } : {}) },
    include: { book: { select: { id: true, title: true, titleBn: true, slug: true } } },
    orderBy: [{ pageNumber: 'asc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json({ notes });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  try {
    const body = await req.json();
    const bookId = String(body.bookId || '');
    const pageNumber = Math.max(1, Number(body.pageNumber || 1));
    const note = String(body.note || '').trim();
    if (!bookId || !note) return NextResponse.json({ error: 'Book and note text required' }, { status: 400 });

    const created = await prisma.readingNote.create({
      data: { userId: user.id, bookId, pageNumber, note },
    });
    return NextResponse.json({ note: created }, { status: 201 });
  } catch (err) {
    console.error('Note error:', err);
    return NextResponse.json({ error: 'Failed to save note' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await req.json();
  await prisma.readingNote.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
