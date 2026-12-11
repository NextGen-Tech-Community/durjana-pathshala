import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, checkUserPremiumAccess } from '@/lib/auth';
import { MediaAudioPlayer } from '@/components/MediaAudioPlayer';

export const dynamic = 'force-dynamic';

export default async function AudiobookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ab = await prisma.audiobook.findUnique({
    where: { slug },
    include: {
      chapters: { orderBy: { chapterNumber: 'asc' } },
    },
  });

  if (!ab) notFound();

  const user = await getCurrentUser();
  const hasAccess =
    ab.accessType === 'FREE' || (await checkUserPremiumAccess(user?.id, user?.role));

  return (
    <MediaAudioPlayer
      kind="audiobook"
      itemId={ab.id}
      title={ab.title}
      titleBn={ab.titleBn}
      subtitle={ab.narrator}
      subtitleBn={ab.narratorBn || ab.narrator}
      description={ab.description}
      descriptionBn={ab.descriptionBn}
      coverImage={ab.coverImage}
      accessType={ab.accessType}
      hasAccess={hasAccess}
      isDownloadable={ab.isDownloadable}
      tracks={ab.chapters.map((c) => ({
        id: c.id,
        number: c.chapterNumber,
        title: c.title,
        titleBn: c.titleBn,
        audioUrl: c.audioUrl || (c.audioFileId ? `/api/v1/files/${c.audioFileId}` : '/audio/audiobook-ch1.wav'),
        durationSeconds: c.durationSeconds,
      }))}
    />
  );
}
