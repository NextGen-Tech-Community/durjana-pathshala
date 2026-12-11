import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: true, guest: true });

  try {
    const body = await req.json();
    const chapterId = body.chapterId ? String(body.chapterId) : null;
    const episodeId = body.episodeId ? String(body.episodeId) : null;
    const currentSeconds = Math.max(0, Math.floor(Number(body.currentSeconds || 0)));
    const durationSeconds = Math.max(1, Math.floor(Number(body.durationSeconds || 1)));
    const completed = currentSeconds >= durationSeconds - 2;

    if (chapterId) {
      await prisma.listeningProgress.upsert({
        where: { userId_chapterId: { userId: user.id, chapterId } },
        update: { currentSeconds, durationSeconds, completed },
        create: { userId: user.id, chapterId, currentSeconds, durationSeconds, completed },
      });
    } else if (episodeId) {
      await prisma.listeningProgress.upsert({
        where: { userId_episodeId: { userId: user.id, episodeId } },
        update: { currentSeconds, durationSeconds, completed },
        create: { userId: user.id, episodeId, currentSeconds, durationSeconds, completed },
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to save listening progress' }, { status: 500 });
  }
}
