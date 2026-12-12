import React from 'react';
import { prisma } from '@/lib/prisma';
import { PublishStatus } from '@prisma/client';
import { CopyrightClaimClient } from '@/components/CopyrightClaimClient';

export const dynamic = 'force-dynamic';

export default async function CopyrightClaimPage({
  searchParams,
}: {
  searchParams: Promise<{ bookId?: string }>;
}) {
  const sp = await searchParams;
  const books = await prisma.book.findMany({
    where: { status: PublishStatus.PUBLISHED },
    select: {
      id: true,
      title: true,
      titleBn: true,
      slug: true,
      sourceName: true,
      author: { select: { name: true, nameBn: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return <CopyrightClaimClient books={books} initialBookId={sp.bookId || ''} />;
}
