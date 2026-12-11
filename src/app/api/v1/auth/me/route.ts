import { NextResponse } from 'next/server';
import { getCurrentUser, hashPassword, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updateData: { name?: string; phone?: string | null; preferredLanguage?: string; passwordHash?: string } = {};

    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      updateData.name = body.name.trim();
    }
    if (body.phone !== undefined) {
      updateData.phone = body.phone ? String(body.phone).trim() : null;
    }
    if (body.preferredLanguage === 'bn' || body.preferredLanguage === 'en') {
      updateData.preferredLanguage = body.preferredLanguage;
    }

    if (body.newPassword) {
      if (!body.currentPassword || String(body.newPassword).length < 6) {
        return NextResponse.json({ error: 'Current password and new password (min 6 chars) required' }, { status: 400 });
      }
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (!dbUser || !(await verifyPassword(String(body.currentPassword), dbUser.passwordHash))) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }
      updateData.passwordHash = await hashPassword(String(body.newPassword));
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredLanguage: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('Update profile error:', err);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
