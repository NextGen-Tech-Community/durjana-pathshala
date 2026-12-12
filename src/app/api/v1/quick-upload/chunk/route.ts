import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { assembleStoredFileBuffer, countPdfPages } from '@/lib/storage';
import { isValidPdfMagicBytes } from '@/lib/security';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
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
    if (stored.uploadedById !== user.id && !user.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const arrayBuf = await chunkBlob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);

    // OWASP A08:2025 — Verify PDF magic header (%PDF-) on first chunk
    if (chunkIndex === 0 && !isValidPdfMagicBytes(bytes)) {
      return NextResponse.json(
        { error: 'Invalid PDF file signature. Only authentic PDF documents are allowed.' },
        { status: 400 }
      );
    }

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

      const assembled = await assembleStoredFileBuffer(fileId);
      if (assembled) {
        pageCount = await countPdfPages(assembled.buffer);
      }
    }

    return NextResponse.json({
      fileId,
      chunkIndex,
      uploadedCount,
      totalChunks: stored.totalChunks,
      isComplete,
      pageCount,
    });
  } catch (err) {
    console.error('Quick upload chunk error:', err);
    return NextResponse.json({ error: 'Failed to store PDF chunk' }, { status: 500 });
  }
}
