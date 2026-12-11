import React from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, checkUserPremiumAccess } from '@/lib/auth';
import { MediaAudioPlayer } from '@/components/MediaAudioPlayer';

export const dynamic = 'force-dynamic';

export default async function PodcastDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pod = await prisma.podcast.findUnique({
    where: { slug },
    include: {
      speaker: true,
      episodes: { orderBy: { episodeNumber: 'asc' } },
    },
  });

  if (!pod) notFound();

  const user = await getCurrentUser();
  const [hasAccess, followRec] = await Promise.all([
    pod.accessType === 'FREE' ? Promise.resolve(true) : checkUserPremiumAccess(user?.id, user?.role),
    user
      ? prisma.podcastFollow.findUnique({ where: { userId_podcastId: { userId: user.id, podcastId: pod.id } } })
      : null,
  ]);

  return (
    <MediaAudioPlayer
      kind="podcast"
      itemId={pod.id}
      title={pod.title}
      titleBn={pod.titleBn}
      subtitle={pod.speaker.name}
      subtitleBn={pod.speaker.nameBn}
      description={pod.description}
      descriptionBn={pod.descriptionBn}
      coverImage={pod.coverImage}
      accessType={pod.accessType}
      hasAccess={hasAccess}
      initialFollowing={Boolean(followRec)}
      tracks={pod.episodes.map((ep) => ({
        id: ep.id,
        number: ep.episodeNumber,
        title: ep.title,
        titleBn: ep.titleBn,
        description: ep.description,
        audioUrl: ep.audioUrl || (ep.audioFileId ? `/api/v1/files/${ep.audioFileId}` : '/audio/podcast-ep1.wav'),
        durationSeconds: ep.durationSeconds,
      }))}
    />
  );
}
