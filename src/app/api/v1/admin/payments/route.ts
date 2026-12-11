import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { logActivity } from '@/lib/utils';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const url = new URL(req.url);
  const status = url.searchParams.get('status') || '';

  const payments = await prisma.payment.findMany({
    where: status ? { status: status as PaymentStatus } : {},
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      subscription: { include: { plan: { select: { name: true, nameBn: true, durationDays: true } } } },
      verifiedBy: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json({
    payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const { paymentId, action, adminNote } = await req.json();
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { subscription: { include: { plan: true } } },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    const now = new Date();

    if (action === 'APPROVE') {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.APPROVED,
          adminNote: adminNote ? String(adminNote) : 'Verified by Admin',
          verifiedById: user.id,
          verifiedAt: now,
        },
      });

      if (payment.subscriptionId && payment.subscription) {
        const durationDays = payment.subscription.plan.durationDays;
        const startDate = now;
        const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: SubscriptionStatus.ACTIVE,
            startDate,
            endDate,
          },
        });

        await prisma.notification.create({
          data: {
            userId: payment.userId,
            title: 'Payment Approved — Subscription Active!',
            titleBn: 'পেমেন্ট অনুমোদিত — সাবস্ক্রিপশন সক্রিয়!',
            message: `Your payment (${payment.orderNumber}) has been verified. Enjoy ${durationDays} days of unlimited premium reading!`,
            messageBn: `আপনার পেমেন্ট (${payment.orderNumber}) যাচাই করা হয়েছে। এখন ${durationDays} দিন আনলিমিটেড প্রিমিয়াম বই পড়ুন!`,
            type: 'SUBSCRIPTION',
          },
        });
      }

      await logActivity({
        userId: user.id,
        action: 'PAYMENT_APPROVED',
        entityType: 'PAYMENT',
        entityId: payment.id,
        details: `${payment.orderNumber} ৳${payment.amount}`,
      });

      return NextResponse.json({ ok: true, status: 'APPROVED' });
    }

    if (action === 'REJECT') {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.REJECTED,
          adminNote: adminNote ? String(adminNote) : 'Transaction ID could not be verified',
          verifiedById: user.id,
          verifiedAt: now,
        },
      });

      if (payment.subscriptionId) {
        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: { status: SubscriptionStatus.CANCELLED },
        });
      }

      await prisma.notification.create({
        data: {
          userId: payment.userId,
          title: 'Payment Verification Issue',
          titleBn: 'পেমেন্ট যাচাই সমস্যা',
          message: `Payment ${payment.orderNumber} was rejected: ${adminNote || 'TrxID not matched.'}`,
          messageBn: `পেমেন্ট ${payment.orderNumber} অনুমোদন করা যায়নি: ${adminNote || 'TrxID মেলেনি।'}`,
          type: 'PAYMENT',
        },
      });

      await logActivity({
        userId: user.id,
        action: 'PAYMENT_REJECTED',
        entityType: 'PAYMENT',
        entityId: payment.id,
        details: `${payment.orderNumber}`,
      });

      return NextResponse.json({ ok: true, status: 'REJECTED' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('Admin payment action error:', err);
    return NextResponse.json({ error: 'Failed to update payment' }, { status: 500 });
  }
}
