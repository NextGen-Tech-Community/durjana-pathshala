import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { assembleStoredFileBuffer, countPdfPages } from '@/lib/storage';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const fileId = String(formData.get('fileId') || '');
    const chunkIndex = Number(formData.get('chunkIndex') ?? -1);
    const chunkBlob = formData.get('chunk');

    if (!fileId || isNaN(chunkIndex) || chunkIndex < 0 || !(chunkBlob instanceof Blob)) {
      return NextResponse.json({ error: 'Missing fileId, chunkIndex, or chunk data' }, { status: 400 });
    }

    const stored = await prisma.storedFile.findUnique({ where: { id: fileId } });
    if (!stored) {
      return NextResponse.json({ error: 'Upload session not found' }, { status: 404 });
    }

    const arrayBuf = await chunkBlob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);

    await prisma.storedFileChunk.upsert({
      where: { fileId_chunkIndex: { fileId, chunkIndex } },
      update: { data: bytes },
      create: { fileId, chunkIndex, data: bytes },
    });

    const uploadedCount = await prisma.storedFileChunk.count({ where: { fileId } });
    let isComplete = false;
    let pageCount: number | null = null;

    if (uploadedCount >= stored.totalChunks) {
      await prisma.storedFile.update({
        where: { id: fileId },
        data: { isComplete: true },
      });
      isComplete = true;

      if (stored.category === 'PDF') {
        const assembled = await assembleStoredFileBuffer(fileId);
        if (assembled) {
          pageCount = await countPdfPages(assembled.buffer);
        }
      }
    }

    return NextResponse.json({
      fileId,
      chunkIndex,
      uploadedCount,
      totalChunks: stored.totalChunks,
      isComplete,
      pageCount,
      url: isComplete ? `/api/v1/files/${fileId}` : null,
    });
  } catch (err) {
    console.error('Upload chunk error:', err);
    return NextResponse.json({ error: 'Failed to store file chunk' }, { status: 500 });
  }
}
