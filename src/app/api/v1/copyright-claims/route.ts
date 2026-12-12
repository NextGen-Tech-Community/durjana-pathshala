import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ claims: [] });

  const claims = await prisma.copyrightClaim.findMany({
    where: user.isAdmin ? {} : { claimantUserId: user.id },
    include: {
      book: { select: { id: true, title: true, titleBn: true, slug: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return NextResponse.json({ claims });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();

  try {
    const body = await req.json();
    const bookId = String(body.bookId || '').trim();
    const claimantName = String(body.claimantName || user?.name || '').trim();
    const claimantEmail = String(body.claimantEmail || user?.email || '').trim();
    const claimantPhone = String(body.claimantPhone || '').trim() || null;
    const claimType = body.claimType === 'REMOVE_BOOK' ? 'REMOVE_BOOK' : 'ENLIST_AUTHOR';
    const proofDetails = String(body.proofDetails || '').trim();

    if (!bookId || !claimantName || !claimantEmail || !proofDetails) {
      return NextResponse.json(
        { error: 'বই, আপনার নাম, ইমেইল এবং প্রমাণের বিবরণ আবশ্যক।' },
        { status: 400 }
      );
    }

    const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) {
      return NextResponse.json({ error: 'বইটি পাওয়া যায়নি।' }, { status: 404 });
    }

    const claim = await prisma.copyrightClaim.create({
      data: {
        bookId,
        claimantUserId: user?.id || null,
        claimantName: claimantName.slice(0, 150),
        claimantEmail: claimantEmail.slice(0, 190),
        claimantPhone: claimantPhone?.slice(0, 30) || null,
        claimType,
        proofDetails: proofDetails.slice(0, 2000),
      },
    });

    return NextResponse.json({ claim });
  } catch (err) {
    console.error('Copyright claim POST error:', err);
    return NextResponse.json({ error: 'কপিরাইট আবেদন জমা দেওয়া যায়নি।' }, { status: 500 });
  }
}
