import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  const { podcastId } = await req.json();
  if (!podcastId) return NextResponse.json({ error: 'podcastId required' }, { status: 400 });

  const existing = await prisma.podcastFollow.findUnique({
    where: { userId_podcastId: { userId: user.id, podcastId } },
  });

  if (existing) {
    await prisma.podcastFollow.delete({ where: { id: existing.id } });
    return NextResponse.json({ following: false });
  }

  await prisma.podcastFollow.create({ data: { userId: user.id, podcastId } });
  return NextResponse.json({ following: true });
}
