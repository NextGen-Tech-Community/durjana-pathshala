import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Mic, Play, Crown } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PodcastsPage() {
  const podcasts = await prisma.podcast.findMany({
    where: { status: 'PUBLISHED' },
    include: {
      speaker: true,
      category: { select: { name: true, nameBn: true } },
      _count: { select: { episodes: true, follows: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[#E5DDD0] pb-6 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#174236] text-white flex items-center justify-center">
          <Mic className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-editorial text-3xl font-bold text-[#1E1915]">পডকাস্ট · Podcasts</h1>
          <p className="text-sm text-[#5C534A]">
            সাহিত্য আড্ডা, বিসিএস ক্যারিয়ার দিকনির্দেশনা ও শিক্ষণীয় আলোচনা সিরিজ।
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {podcasts.map((pod) => (
          <Link
            key={pod.id}
            href={`/podcasts/${pod.slug}`}
            className="paper-card paper-card-hover rounded-2xl overflow-hidden flex flex-col group"
          >
            <div className="relative h-56 bg-[#2D241E] overflow-hidden">
              <img
                src={pod.coverImage}
                alt={pod.titleBn}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                {pod.accessType === 'FREE' ? (
                  <span className="px-2.5 py-1 rounded-md bg-[#1B4D3E] text-white text-xs font-bold">ফ্রি · Free</span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E1915]/90 text-[#F5D487] text-xs font-bold">
                    <Crown className="w-3 h-3" /> প্রিমিয়াম · Pro
                  </span>
                )}
              </div>
              <div className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-[#174236] text-white flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </div>
            </div>
            <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#174236] font-semibold">{pod.category.nameBn}</p>
                <h2 className="font-editorial text-lg font-bold text-[#1E1915] group-hover:text-[#174236] mt-0.5">
                  {pod.titleBn}
                </h2>
                <p className="text-xs text-[#5C534A] mt-1">{pod.title}</p>
              </div>
              <div className="pt-3 border-t border-[#EFE8DC] flex items-center justify-between text-xs text-[#7D7267]">
                <span>বক্তা: {pod.speaker.nameBn}</span>
                <span>{pod._count.episodes} পর্ব</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
