import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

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

  try {
    const body = await req.json();
    const amount = Number(body.amount || 0);
    const method = body.method === 'NAGAD' ? 'NAGAD' : 'BKASH';
    const accountNumber = String(body.accountNumber || '').trim();

    if (isNaN(amount) || amount < MIN_WITHDRAWAL_BDT) {
      return NextResponse.json(
        { error: `সর্বনিম্ন ৳${MIN_WITHDRAWAL_BDT} হলে টাকা তুলতে পারবেন।` },
        { status: 400 }
      );
    }
    if (accountNumber.length < 10) {
      return NextResponse.json({ error: 'সঠিক bKash বা Nagad নম্বর দিন।' }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { walletBalance: true },
    });
    const balance = Number(dbUser?.walletBalance || 0);
    if (balance < amount) {
      return NextResponse.json({ error: 'পর্যাপ্ত ব্যালেন্স নেই।' }, { status: 400 });
    }

    const withdrawal = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { walletBalance: { decrement: amount } },
      });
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

    return NextResponse.json({
      withdrawal: { ...withdrawal, amount: Number(withdrawal.amount) },
    });
  } catch (err) {
    console.error('Withdrawal POST error:', err);
    return NextResponse.json({ error: 'উইথড্র রিকোয়েস্ট পাঠানো যায়নি।' }, { status: 500 });
  }
}
