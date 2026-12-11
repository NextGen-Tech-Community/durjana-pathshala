import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { UserDashboardClient } from '@/components/UserDashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?next=/dashboard');
  }

  const [readingHistory, favorites, bookmarks, notes, payments, bookRequests, notifications] =
    await Promise.all([
      prisma.readingProgress.findMany({
        where: { userId: user.id },
        include: { book: { select: { id: true, title: true, titleBn: true, slug: true, coverImage: true } } },
        orderBy: { lastReadAt: 'desc' },
      }),
      prisma.favorite.findMany({
        where: { userId: user.id },
        include: { book: { select: { id: true, title: true, titleBn: true, slug: true, coverImage: true, bookType: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.bookmark.findMany({
        where: { userId: user.id },
        include: { book: { select: { id: true, title: true, titleBn: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.readingNote.findMany({
        where: { userId: user.id },
        include: { book: { select: { id: true, title: true, titleBn: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.bookRequest.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

  return (
    <UserDashboardClient
      data={{
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          preferredLanguage: user.preferredLanguage,
        },
        activeSubscription: user.activeSubscription
          ? {
              id: user.activeSubscription.id,
              startDate: user.activeSubscription.startDate.toISOString(),
              endDate: user.activeSubscription.endDate.toISOString(),
              plan: {
                name: user.activeSubscription.plan.name,
                nameBn: user.activeSubscription.plan.nameBn,
                price: Number(user.activeSubscription.plan.price),
              },
            }
          : null,
        readingHistory: readingHistory.map((h) => ({ ...h, lastReadAt: h.lastReadAt.toISOString() })),
        favorites,
        bookmarks,
        notes,
        payments: payments.map((p) => ({ ...p, amount: Number(p.amount), createdAt: p.createdAt.toISOString() })),
        bookRequests: bookRequests.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
        notifications: notifications.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })),
      }}
    />
  );
}
