import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { logActivity } from '@/lib/utils';
import { ContentAccessType, PublishStatus } from '@prisma/client';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    const book = await prisma.book.findFirst({
      where: isUuid ? { id } : { slug: id },
      include: {
        category: true,
        author: true,
        publisher: true,
        reviews: {
          where: { status: 'APPROVED' },
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    return NextResponse.json({ book: { ...book, price: Number(book.price) } });
  } catch (err) {
    console.error('Book GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.book.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: String(body.title).trim() }),
        ...(body.titleBn !== undefined && { titleBn: String(body.titleBn).trim() }),
        ...(body.description !== undefined && { description: String(body.description).trim() }),
        ...(body.descriptionBn !== undefined && { descriptionBn: String(body.descriptionBn).trim() }),
        ...(body.coverImage !== undefined && { coverImage: String(body.coverImage).trim() }),
        ...(body.pdfFileId !== undefined && { pdfFileId: body.pdfFileId || null }),
        ...(body.pdfUrl !== undefined && { pdfUrl: body.pdfUrl || null }),
        ...(body.bookType !== undefined && { bookType: body.bookType as ContentAccessType }),
        ...(body.price !== undefined && { price: Number(body.price) }),
        ...(body.pageCount !== undefined && { pageCount: Math.max(1, Number(body.pageCount)) }),
        ...(body.isFeatured !== undefined && { isFeatured: Boolean(body.isFeatured) }),
        ...(body.isPopular !== undefined && { isPopular: Boolean(body.isPopular) }),
        ...(body.isDownloadable !== undefined && { isDownloadable: Boolean(body.isDownloadable) }),
        ...(body.isReadableOnline !== undefined && { isReadableOnline: Boolean(body.isReadableOnline) }),
        ...(body.status !== undefined && { status: body.status as PublishStatus }),
        ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
        ...(body.authorId !== undefined && { authorId: body.authorId }),
      },
    });

    await logActivity({
      userId: user.id,
      action: 'BOOK_UPDATED',
      entityType: 'BOOK',
      entityId: updated.id,
      details: updated.title,
    });

    return NextResponse.json({ book: { ...updated, price: Number(updated.price) } });
  } catch (err) {
    console.error('Book PUT error:', err);
    return NextResponse.json({ error: 'Failed to update book' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.book.delete({ where: { id } });

    await logActivity({
      userId: user.id,
      action: 'BOOK_DELETED',
      entityType: 'BOOK',
      entityId: id,
      details: deleted.title,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Book DELETE error:', err);
    return NextResponse.json({ error: 'Failed to delete book' }, { status: 500 });
  }
}
