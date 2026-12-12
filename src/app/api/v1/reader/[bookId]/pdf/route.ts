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
      const rangeHeader = req.headers.get('range');
      const fetchHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (compatible; DurjanaPathshala/1.0)',
      };
      if (rangeHeader) {
        fetchHeaders['Range'] = rangeHeader;
      }

      const upstream = await fetch(book.pdfUrl, {
        headers: fetchHeaders,
        redirect: 'follow',
      });

      if (!upstream.ok && upstream.status !== 206) {
        return NextResponse.json(
          { error: `Could not stream PDF from upstream (${upstream.status})` },
          { status: 502 }
        );
      }

      const headers = new Headers();
      headers.set('Content-Type', 'application/pdf');
      headers.set('Accept-Ranges', 'bytes');
      headers.set(
        'Content-Disposition',
        `${asDownload ? 'attachment' : 'inline'}; filename="${book.slug}.pdf"`
      );
      headers.set('Cache-Control', 'private, max-age=3600');

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) headers.set('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) headers.set('Content-Range', contentRange);

      return new Response(upstream.body, {
        status: upstream.status === 206 ? 206 : 200,
        headers,
      });
    }

    return NextResponse.json({ error: 'No PDF attached to this book yet' }, { status: 404 });
  } catch (err) {
    console.error('Reader PDF error:', err);
    return NextResponse.json({ error: 'Failed to serve PDF' }, { status: 500 });
  }
}
