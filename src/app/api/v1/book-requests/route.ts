import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { RequestStatus } from '@prisma/client';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ requests: [] });

  const requests = await prisma.bookRequest.findMany({
    where: user.isAdmin ? {} : { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ requests });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const bookTitle = String(body.bookTitle || '').trim();
    const requesterName = String(body.requesterName || user?.name || '').trim();
    const requesterEmail = String(body.requesterEmail || user?.email || '').trim();

    if (!bookTitle || !requesterName || !requesterEmail) {
      return NextResponse.json({ error: 'Name, email, and book title are required' }, { status: 400 });
    }

    const created = await prisma.bookRequest.create({
      data: {
        userId: user?.id ?? null,
        requesterName,
        requesterEmail,
        bookTitle,
        authorName: body.authorName ? String(body.authorName).trim() : null,
        category: body.category ? String(body.category).trim() : null,
        notes: body.notes ? String(body.notes).trim() : null,
      },
    });

    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    console.error('Book request POST error:', err);
    return NextResponse.json({ error: 'Failed to submit request' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const { id, status, adminReply } = await req.json();
    const updated = await prisma.bookRequest.update({
      where: { id },
      data: {
        status: status as RequestStatus,
        adminReply: adminReply ? String(adminReply) : null,
      },
    });
    return NextResponse.json({ request: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update request' }, { status: 500 });
  }
}
