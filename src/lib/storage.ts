import { prisma } from './prisma';
import { PDFDocument } from 'pdf-lib';

export const CHUNK_SIZE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB per chunk (safe under Vercel 4.5MB body limit)

export async function assembleStoredFileBuffer(fileId: string): Promise<{
  buffer: Buffer;
  filename: string;
  mimeType: string;
  size: number;
} | null> {
  const file = await prisma.storedFile.findUnique({
    where: { id: fileId },
    include: {
      chunks: {
        orderBy: { chunkIndex: 'asc' },
      },
    },
  });

  if (!file || !file.isComplete || file.chunks.length === 0) {
    return null;
  }

  const buffers = file.chunks.map((c) => Buffer.from(c.data));
  const combined = Buffer.concat(buffers);

  return {
    buffer: combined,
    filename: file.filename,
    mimeType: file.mimeType,
    size: combined.length,
  };
}

export async function countPdfPages(buffer: Buffer): Promise<number> {
  try {
    const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    return Math.max(1, pdfDoc.getPageCount());
  } catch {
    return 1;
  }
}

export function createRangeResponse(
  buffer: Buffer,
  mimeType: string,
  filename: string,
  rangeHeader: string | null,
  asDownload = false
): Response {
  const totalLength = buffer.length;
  const disposition = asDownload
    ? `attachment; filename="${encodeURIComponent(filename)}"`
    : `inline; filename="${encodeURIComponent(filename)}"`;

  const commonHeaders: Record<string, string> = {
    'Content-Type': mimeType,
    'Accept-Ranges': 'bytes',
    'Content-Disposition': disposition,
    'Cache-Control': 'private, max-age=3600',
  };

  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const parts = rangeHeader.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : totalLength - 1;

    if (!isNaN(start) && start >= 0 && start < totalLength) {
      const clampedEnd = Math.min(isNaN(end) ? totalLength - 1 : end, totalLength - 1);
      const chunk = buffer.subarray(start, clampedEnd + 1);
      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...commonHeaders,
          'Content-Range': `bytes ${start}-${clampedEnd}/${totalLength}`,
          'Content-Length': String(chunk.length),
        },
      });
    }
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      ...commonHeaders,
      'Content-Length': String(totalLength),
    },
  });
}
