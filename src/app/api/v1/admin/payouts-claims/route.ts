import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PublishStatus } from '@prisma/client';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const [withdrawals, claims] = await Promise.all([
    prisma.withdrawalRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
    prisma.copyrightClaim.findMany({
      include: {
        book: { select: { id: true, title: true, titleBn: true, slug: true, status: true } },
        claimantUser: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
  ]);

  return NextResponse.json({
    withdrawals: withdrawals.map((w) => ({ ...w, amount: Number(w.amount) })),
    claims,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();

    if (body.kind === 'WITHDRAWAL') {
      const id = String(body.id || '');
      const status = body.status === 'PAID' ? 'PAID' : 'REJECTED';
      const transactionRef = String(body.transactionRef || '').trim() || null;

      const existing = await prisma.withdrawalRequest.findUnique({ where: { id } });
      if (!existing || existing.status !== 'PENDING') {
        return NextResponse.json({ error: 'Pending withdrawal not found' }, { status: 404 });
      }

      await prisma.$transaction(async (tx) => {
        await tx.withdrawalRequest.update({
          where: { id },
          data: { status, transactionRef, processedAt: new Date() },
        });
        if (status === 'PAID') {
          await tx.user.update({
            where: { id: existing.userId },
            data: { totalWithdrawn: { increment: existing.amount } },
          });
        } else {
          // Refund back to user's wallet on rejection
          await tx.user.update({
            where: { id: existing.userId },
            data: { walletBalance: { increment: existing.amount } },
          });
        }
      });

      return NextResponse.json({ ok: true });
    }

    if (body.kind === 'COPYRIGHT_CLAIM') {
      const id = String(body.id || '');
      const action = String(body.action || ''); // ENLIST | REMOVE | REJECT

      const claim = await prisma.copyrightClaim.findUnique({ where: { id } });
      if (!claim) return NextResponse.json({ error: 'Claim not found' }, { status: 404 });

      if (action === 'ENLIST') {
        // Find claimant user by ID or email so they receive ৳50/1,000 50%-read earnings!
        const ownerUser =
          (claim.claimantUserId
            ? await prisma.user.findUnique({ where: { id: claim.claimantUserId } })
            : null) ||
          (await prisma.user.findUnique({ where: { email: claim.claimantEmail } }));

        await prisma.$transaction(async (tx) => {
          await tx.book.update({
            where: { id: claim.bookId },
            data: {
              copyrightStatus: `Verified Author: ${claim.claimantName}`,
              ...(ownerUser ? { copyrightOwnerId: ownerUser.id } : {}),
            },
          });
          await tx.copyrightClaim.update({
            where: { id },
            data: {
              status: 'APPROVED_ENLISTED',
              resolvedAt: new Date(),
              adminNote: ownerUser
                ? 'Enlisted as verified author for ৳50/1,000 50%-read earnings.'
                : 'Claim approved; awaiting author account matching email.',
            },
          });
        });
      } else if (action === 'REMOVE') {
        await prisma.$transaction(async (tx) => {
          await tx.book.update({
            where: { id: claim.bookId },
            data: { status: PublishStatus.ARCHIVED, copyrightStatus: 'Removed by Copyright Owner' },
          });
          await tx.copyrightClaim.update({
            where: { id },
            data: { status: 'APPROVED_REMOVED', resolvedAt: new Date() },
          });
        });
      } else {
        await prisma.copyrightClaim.update({
          where: { id },
          data: { status: 'REJECTED', resolvedAt: new Date() },
        });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
  } catch (err) {
    console.error('Admin payout/claim PATCH error:', err);
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
  }
}
