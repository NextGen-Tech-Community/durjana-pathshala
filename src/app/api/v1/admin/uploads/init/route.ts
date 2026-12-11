import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { StoredFileCategory } from '@prisma/client';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const filename = String(body.filename || 'file.bin').slice(0, 250);
    const mimeType = String(body.mimeType || 'application/octet-stream').slice(0, 120);
    const size = Math.max(1, Number(body.size || 1));
    const totalChunks = Math.max(1, Math.min(100, Number(body.totalChunks || 1)));
    const category = (['PDF', 'COVER', 'AUDIO', 'AVATAR'].includes(body.category)
      ? body.category
      : 'PDF') as StoredFileCategory;

    if (size > 60 * 1024 * 1024) {
      return NextResponse.json({ error: 'File exceeds 60MB maximum limit' }, { status: 400 });
    }

    const stored = await prisma.storedFile.create({
      data: {
        filename,
        mimeType,
        size,
        totalChunks,
        category,
        isComplete: false,
        uploadedById: user.id,
      },
    });

    return NextResponse.json({
      fileId: stored.id,
      totalChunks: stored.totalChunks,
    });
  } catch (err) {
    console.error('Upload init error:', err);
    return NextResponse.json({ error: 'Failed to initialize upload' }, { status: 500 });
  }
}
