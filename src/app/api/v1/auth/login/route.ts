import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyPassword, setSessionCookie } from '@/lib/auth';
import { logActivity } from '@/lib/utils';
import { checkRateLimit, getClientIp } from '@/lib/security';

const loginSchema = z.object({
  identifier: z.string().min(3).max(190), // email or phone
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse({
      identifier: body.identifier || body.email,
      password: body.password,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Email/phone and password are required' }, { status: 400 });
    }

    const idVal = parsed.data.identifier.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: idVal }, { phone: parsed.data.identifier.trim() }],
      },
    });

    if (!user) {
      await logActivity({ action: 'LOGIN_FAILED', entityType: 'SECURITY', details: `Unknown identifier from ${ip}` });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    if (user.status === 'BLOCKED') {
      return NextResponse.json({ error: 'Your account has been suspended. Contact support.' }, { status: 403 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await logActivity({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'SECURITY',
        entityId: user.id,
        details: `Wrong password from ${ip}`,
      });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    await logActivity({
      userId: user.id,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: user.id,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
