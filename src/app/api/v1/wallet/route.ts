import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { checkRateLimit } from '@/lib/security';
import { logActivity } from '@/lib/utils';

const MIN_WITHDRAWAL_BDT = 50;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [dbUser, transactions, withdrawals, myBooks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        walletBalance: true,
        totalEarned: true,
        totalWithdrawn: true,
        completedBooksCount: true,
      },
    }),
    prisma.walletTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        book: { select: { title: true, titleBn: true, slug: true } },
      },
    }),
    prisma.withdrawalRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.book.findMany({
      where: {
        OR: [{ copyrightOwnerId: user.id }, { createdById: user.id, copyrightOwnerId: null }],
      },
      select: {
        id: true,
        title: true,
        titleBn: true,
        slug: true,
        viewsCount: true,
        qualifiedViewsCount: true,
      },
      orderBy: { qualifiedViewsCount: 'desc' },
      take: 20,
    }),
  ]);

  const totalQualifiedViews = myBooks.reduce((sum, b) => sum + b.qualifiedViewsCount, 0);

  return NextResponse.json({
    wallet: {
      balance: Number(dbUser?.walletBalance || 0),
      totalEarned: Number(dbUser?.totalEarned || 0),
      totalWithdrawn: Number(dbUser?.totalWithdrawn || 0),
      completedBooksCount: dbUser?.completedBooksCount || 0,
      totalQualifiedViews,
      minWithdrawal: MIN_WITHDRAWAL_BDT,
      authorRatePer1000: 50,
      readerRewardPer10Books: 50,
    },
    books: myBooks.map((b) => ({
      ...b,
      estimatedEarnings: Number(((b.qualifiedViewsCount * 50) / 1000).toFixed(2)),
    })),
    transactions: transactions.map((t) => ({
      ...t,
      amount: Number(t.amount),
      createdAt: t.createdAt.toISOString(),
    })),
    withdrawals: withdrawals.map((w) => ({
      ...w,
      amount: Number(w.amount),
      createdAt: w.createdAt.toISOString(),
      processedAt: w.processedAt?.toISOString() || null,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rl = checkRateLimit(`wallet:${user.id}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const amount = Number(body.amount || 0);
    const method = body.method === 'NAGAD' ? 'NAGAD' : 'BKASH';
    const accountNumber = String(body.accountNumber || '').replace(/[^0-9+]/g, '').trim();

    if (isNaN(amount) || !Number.isFinite(amount) || amount < MIN_WITHDRAWAL_BDT || amount > 50000) {
      return NextResponse.json(
        { error: `সর্বনিম্ন ৳${MIN_WITHDRAWAL_BDT} হলে টাকা তুলতে পারবেন।` },
        { status: 400 }
      );
    }
    if (accountNumber.length < 10 || accountNumber.length > 16) {
      return NextResponse.json({ error: 'সঠিক bKash বা Nagad নম্বর দিন।' }, { status: 400 });
    }

    const withdrawal = await prisma.$transaction(async (tx) => {
      // OWASP A06:2025 — Atomic balance check prevents double-spend race condition
      const updated = await tx.user.updateMany({
        where: { id: user.id, walletBalance: { gte: amount } },
        data: { walletBalance: { decrement: amount } },
      });
      if (updated.count === 0) {
        throw new Error('INSUFFICIENT_BALANCE');
      }
      const wr = await tx.withdrawalRequest.create({
        data: {
          userId: user.id,
          amount,
          method,
          accountNumber,
          status: 'PENDING',
        },
      });
      await tx.walletTransaction.create({
        data: {
          userId: user.id,
          type: 'WITHDRAWAL',
          amount: -amount,
          description: `উইথড্র রিকোয়েস্ট (${method}: ${accountNumber})`,
        },
      });
      return wr;
    });

    await logActivity({
      userId: user.id,
      action: 'WITHDRAWAL_REQUESTED',
      entityType: 'WithdrawalRequest',
      entityId: withdrawal.id,
      details: `${method} ${accountNumber} · ৳${amount}`,
    });

    return NextResponse.json({
      withdrawal: { ...withdrawal, amount: Number(withdrawal.amount) },
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json({ error: 'পর্যাপ্ত ব্যালেন্স নেই।' }, { status: 400 });
    }
    console.error('Withdrawal POST error:', err);
    return NextResponse.json({ error: 'উইথড্র রিকোয়েস্ট পাঠানো যায়নি।' }, { status: 500 });
  }
}
