import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { AccountStatus, SubscriptionStatus, UserRole } from '@prisma/client';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      subscriptions: {
        where: { status: 'ACTIVE', endDate: { gt: new Date() } },
        include: { plan: { select: { name: true, nameBn: true } } },
        take: 1,
      },
      _count: { select: { readingProgress: true, payments: true } },
    },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  const admin = await getCurrentUser();
  if (!admin || !admin.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const userId = String(body.userId || '');
    if (!userId) return NextResponse.json({ error: 'userId required' }, { status: 400 });

    if (body.grantDays) {
      const days = Math.max(1, Math.min(365, Number(body.grantDays)));
      const plan = await prisma.subscriptionPlan.findFirst({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
      if (!plan) return NextResponse.json({ error: 'No subscription plan configured' }, { status: 400 });

      const now = new Date();
      const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      await prisma.subscription.create({
        data: {
          userId,
          planId: plan.id,
          startDate: now,
          endDate: end,
          status: SubscriptionStatus.ACTIVE,
        },
      });
      return NextResponse.json({ ok: true, grantedDays: days });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(body.role ? { role: body.role as UserRole } : {}),
        ...(body.status ? { status: body.status as AccountStatus } : {}),
      },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('Admin user PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
