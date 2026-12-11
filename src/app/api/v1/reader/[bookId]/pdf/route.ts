import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, checkUserBookAccess } from '@/lib/auth';
import { assembleStoredFileBuffer, createRangeResponse } from '@/lib/storage';

export async function GET(
  req: Request,
  context: { params: Promise<{ bookId: string }> }
) {
  try {
    const { bookId } = await context.params;
    const url = new URL(req.url);
    const asDownload = url.searchParams.get('download') === '1';

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        slug: true,
        bookType: true,
        isDownloadable: true,
        isReadableOnline: true,
        pdfFileId: true,
        pdfUrl: true,
      },
    });

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const user = await getCurrentUser();
    const access = await checkUserBookAccess(user?.id, book, user?.role);

    if (!access.canRead) {
      return NextResponse.json(
        { error: 'Subscription required to access this book', reason: access.reason },
        { status: 403 }
      );
    }

    if (asDownload && !access.canDownload) {
      return NextResponse.json({ error: 'PDF download is disabled for this book' }, { status: 403 });
    }

    if (asDownload) {
      await Promise.all([
        prisma.book.update({
          where: { id: book.id },
          data: { downloadsCount: { increment: 1 } },
        }),
        prisma.downloadLog.create({
          data: {
            userId: user?.id ?? null,
            bookId: book.id,
          },
        }),
      ]);
    }

    if (book.pdfFileId) {
      const assembled = await assembleStoredFileBuffer(book.pdfFileId);
      if (!assembled) {
        return NextResponse.json({ error: 'PDF file not found in storage' }, { status: 404 });
      }
      const rangeHeader = req.headers.get('range');
      return createRangeResponse(
        assembled.buffer,
        'application/pdf',
        `${book.slug}.pdf`,
        rangeHeader,
        asDownload
      );
    }

    if (book.pdfUrl) {
      return NextResponse.redirect(book.pdfUrl);
    }

    return NextResponse.json({ error: 'No PDF attached to this book yet' }, { status: 404 });
  } catch (err) {
    console.error('Reader PDF error:', err);
    return NextResponse.json({ error: 'Failed to serve PDF' }, { status: 500 });
  }
}
