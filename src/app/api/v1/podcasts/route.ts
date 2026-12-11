import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify, logActivity } from '@/lib/utils';
import { ContentAccessType, PublishStatus } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim() || '';

    const podcasts = await prisma.podcast.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { titleBn: { contains: q, mode: 'insensitive' } },
                { speaker: { name: { contains: q, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        speaker: true,
        category: { select: { id: true, name: true, nameBn: true, slug: true } },
        episodes: { orderBy: { episodeNumber: 'asc' } },
        _count: { select: { follows: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ podcasts });
  } catch (err) {
    console.error('Podcasts GET error:', err);
    return NextResponse.json({ error: 'Failed to load podcasts' }, { status: 500 });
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
    if (!title || !body.categoryId) {
      return NextResponse.json({ error: 'Podcast title and category are required' }, { status: 400 });
    }

    let speakerId = body.speakerId as string | undefined;
    if (!speakerId) {
      const sName = String(body.speakerName || 'Guest Speaker').trim();
      const sSlug = `${slugify(sName)}-${Date.now().toString(36).slice(-4)}`;
      const sp = await prisma.speaker.create({
        data: { name: sName, nameBn: String(body.speakerNameBn || sName).trim(), slug: sSlug },
      });
      speakerId = sp.id;
    }

    const baseSlug = slugify(title);
    const exists = await prisma.podcast.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    const episodesInput = Array.isArray(body.episodes) ? body.episodes : [];

    const podcast = await prisma.podcast.create({
      data: {
        title,
        titleBn,
        slug,
        description: String(body.description || titleBn),
        descriptionBn: String(body.descriptionBn || body.description || titleBn),
        coverImage: String(body.coverImage || '/covers/cover-podcast.svg'),
        accessType: body.accessType === 'PREMIUM' ? ContentAccessType.PREMIUM : ContentAccessType.FREE,
        isFeatured: Boolean(body.isFeatured),
        status: PublishStatus.PUBLISHED,
        speakerId,
        categoryId: body.categoryId,
        episodes: {
          create: episodesInput.map(
            (ep: { title: string; titleBn?: string; description?: string; audioFileId?: string; audioUrl?: string; durationSeconds?: number }, idx: number) => ({
              episodeNumber: idx + 1,
              title: String(ep.title || `Episode ${idx + 1}`),
              titleBn: String(ep.titleBn || ep.title || `পর্ব ${idx + 1}`),
              description: ep.description || null,
              audioFileId: ep.audioFileId || null,
              audioUrl: ep.audioUrl || (ep.audioFileId ? `/api/v1/files/${ep.audioFileId}` : '/audio/podcast-ep1.wav'),
              durationSeconds: Number(ep.durationSeconds || 60),
            })
          ),
        },
      },
      include: { episodes: true, speaker: true },
    });

    await logActivity({ userId: user.id, action: 'PODCAST_CREATED', entityType: 'PODCAST', entityId: podcast.id, details: title });
    return NextResponse.json({ podcast }, { status: 201 });
  } catch (err) {
    console.error('Podcast POST error:', err);
    return NextResponse.json({ error: 'Failed to create podcast' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }
  try {
    const { id } = await req.json();
    await prisma.podcast.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete podcast' }, { status: 500 });
  }
}
