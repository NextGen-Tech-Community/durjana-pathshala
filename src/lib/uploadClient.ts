export const CLIENT_CHUNK_SIZE = 1.5 * 1024 * 1024; // 1.5MB chunks (safe under Vercel 4.5MB limit)

export interface UploadResult {
  fileId: string;
  url: string;
  pageCount: number | null;
}

export async function uploadFileInChunks(
  file: File,
  category: 'PDF' | 'COVER' | 'AUDIO' | 'AVATAR',
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const totalChunks = Math.max(1, Math.ceil(file.size / CLIENT_CHUNK_SIZE));

  const initRes = await fetch('/api/v1/admin/uploads/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type || (category === 'PDF' ? 'application/pdf' : 'application/octet-stream'),
      size: file.size,
      totalChunks,
      category,
    }),
  });

  const initData = await initRes.json();
  if (!initRes.ok) {
    throw new Error(initData.error || 'Failed to initialize upload');
  }

  const fileId: string = initData.fileId;
  let lastResult: { url?: string; pageCount?: number | null } = {};

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CLIENT_CHUNK_SIZE;
    const end = Math.min(file.size, start + CLIENT_CHUNK_SIZE);
    const slice = file.slice(start, end);

    const formData = new FormData();
    formData.append('fileId', fileId);
    formData.append('chunkIndex', String(i));
    formData.append('chunk', slice, file.name);

    const chunkRes = await fetch('/api/v1/admin/uploads/chunk', {
      method: 'POST',
      body: formData,
    });
    const chunkData = await chunkRes.json();
    if (!chunkRes.ok) {
      throw new Error(chunkData.error || `Failed uploading chunk ${i + 1}/${totalChunks}`);
    }

    lastResult = chunkData;
    onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
  }

  return {
    fileId,
    url: lastResult.url || `/api/v1/files/${fileId}`,
    pageCount: lastResult.pageCount ?? null,
  };
}
