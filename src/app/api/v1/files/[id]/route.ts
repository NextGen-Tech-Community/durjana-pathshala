import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { assembleStoredFileBuffer, createRangeResponse } from '@/lib/storage';
import { getCurrentUser, checkUserPremiumAccess } from '@/lib/auth';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const stored = await prisma.storedFile.findUnique({ where: { id } });
    if (!stored || !stored.isComplete) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Protect PDF files from direct unauthenticated bypass — PDFs must be served through /api/v1/reader/[bookId]/pdf unless admin
    if (stored.category === 'PDF') {
      const user = await getCurrentUser();
      if (!user?.isAdmin) {
        const book = await prisma.book.findFirst({ where: { pdfFileId: id } });
        if (book && book.bookType === 'PREMIUM') {
          const allowed = await checkUserPremiumAccess(user?.id, user?.role);
          if (!allowed) {
            return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
          }
        }
      }
    }

    if (stored.externalUrl) {
      return NextResponse.redirect(stored.externalUrl);
    }

    const assembled = await assembleStoredFileBuffer(id);
    if (!assembled) {
      return NextResponse.json({ error: 'File binary unavailable' }, { status: 404 });
    }

    const rangeHeader = req.headers.get('range');
    return createRangeResponse(assembled.buffer, assembled.mimeType, assembled.filename, rangeHeader, false);
  } catch (err) {
    console.error('File serve error:', err);
    return NextResponse.json({ error: 'Failed to load file' }, { status: 500 });
  }
}
