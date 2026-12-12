import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { StoredFileCategory } from '@prisma/client';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to upload a PDF' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const filename = String(body.filename || 'book.pdf').slice(0, 250);
    const mimeType = String(body.mimeType || 'application/pdf').slice(0, 120);
    const size = Math.max(1, Number(body.size || 1));
    const totalChunks = Math.max(1, Math.min(80, Number(body.totalChunks || 1)));

    if (!filename.toLowerCase().endsWith('.pdf') && !mimeType.includes('pdf')) {
      return NextResponse.json({ error: 'Only PDF files are supported' }, { status: 400 });
    }
    if (size > 60 * 1024 * 1024) {
      return NextResponse.json({ error: 'PDF exceeds 60MB maximum limit' }, { status: 400 });
    }

    const stored = await prisma.storedFile.create({
      data: {
        filename,
        mimeType: 'application/pdf',
        size,
        totalChunks,
        category: StoredFileCategory.PDF,
        isComplete: false,
        uploadedById: user.id,
      },
    });

    return NextResponse.json({
      fileId: stored.id,
      totalChunks: stored.totalChunks,
    });
  } catch (err) {
    console.error('Quick upload init error:', err);
    return NextResponse.json({ error: 'Failed to initialize upload' }, { status: 500 });
  }
}
