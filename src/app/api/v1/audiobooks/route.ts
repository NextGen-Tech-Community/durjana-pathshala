import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify, logActivity } from '@/lib/utils';
import { ContentAccessType, PublishStatus } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim() || '';

    const audiobooks = await prisma.audiobook.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { titleBn: { contains: q, mode: 'insensitive' } },
                { narrator: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        author: { select: { id: true, name: true, nameBn: true, slug: true } },
        category: { select: { id: true, name: true, nameBn: true, slug: true } },
        chapters: { orderBy: { chapterNumber: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      audiobooks: audiobooks.map((a) => ({ ...a, price: Number(a.price) })),
    });
  } catch (err) {
    console.error('Audiobooks GET error:', err);
    return NextResponse.json({ error: 'Failed to load audiobooks' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const titleBn = String(body.titleBn || title).trim();
    if (!title || !body.categoryId || !body.authorId) {
      return NextResponse.json({ error: 'Title, category, and author are required' }, { status: 400 });
    }

    const baseSlug = slugify(title);
    const exists = await prisma.audiobook.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    const chaptersInput = Array.isArray(body.chapters) ? body.chapters : [];

    const audiobook = await prisma.audiobook.create({
      data: {
        title,
        titleBn,
        slug,
        description: String(body.description || titleBn),
        descriptionBn: String(body.descriptionBn || body.description || titleBn),
        coverImage: String(body.coverImage || '/covers/cover-audiobook.svg'),
        narrator: String(body.narrator || 'Durjana Studio'),
        narratorBn: String(body.narratorBn || body.narrator || 'দূর্জনা স্টুডিও'),
        accessType: body.accessType === 'FREE' ? ContentAccessType.FREE : ContentAccessType.PREMIUM,
        price: Number(body.price || 0),
        isFeatured: Boolean(body.isFeatured),
        isDownloadable: body.isDownloadable !== false,
        status: PublishStatus.PUBLISHED,
        authorId: body.authorId,
        categoryId: body.categoryId,
        chapters: {
          create: chaptersInput.map(
            (ch: { title: string; titleBn?: string; audioFileId?: string; audioUrl?: string; durationSeconds?: number }, idx: number) => ({
              chapterNumber: idx + 1,
              title: String(ch.title || `Chapter ${idx + 1}`),
              titleBn: String(ch.titleBn || ch.title || `অধ্যায় ${idx + 1}`),
              audioFileId: ch.audioFileId || null,
              audioUrl: ch.audioUrl || (ch.audioFileId ? `/api/v1/files/${ch.audioFileId}` : '/audio/audiobook-ch1.wav'),
              durationSeconds: Number(ch.durationSeconds || 60),
            })
          ),
        },
      },
      include: { chapters: true },
    });

    await logActivity({ userId: user.id, action: 'AUDIOBOOK_CREATED', entityType: 'AUDIOBOOK', entityId: audiobook.id, details: title });
    return NextResponse.json({ audiobook }, { status: 201 });
  } catch (err) {
    console.error('Audiobook POST error:', err);
    return NextResponse.json({ error: 'Failed to create audiobook' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }
  try {
    const { id } = await req.json();
    await prisma.audiobook.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete audiobook' }, { status: 500 });
  }
}
