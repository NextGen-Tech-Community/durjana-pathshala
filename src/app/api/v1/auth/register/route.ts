import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { logActivity } from '@/lib/utils';

const registerSchema = z.object({
  name: z.string().min(2).max(150),
  email: z.string().email().max(190),
  phone: z.string().max(25).optional().nullable(),
  password: z.string().min(6).max(100),
  preferredLanguage: z.enum(['bn', 'en']).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid registration details', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        phone: parsed.data.phone?.trim() || null,
        passwordHash,
        preferredLanguage: parsed.data.preferredLanguage || 'bn',
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredLanguage: true,
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Durjana Pathshala!',
        titleBn: 'দূর্জনা পাঠশালায় স্বাগতম!',
        message: 'Explore free PDF books or activate the ৳20/month Reader Pass to unlock all premium books, audiobooks, and podcasts.',
        messageBn: 'ফ্রি PDF বই পড়ুন অথবা মাসিক মাত্র ৳২০ সাবস্ক্রিপশন নিয়ে সকল প্রিমিয়াম বই, অডিওবুক ও পডকাস্ট আনলক করুন।',
        type: 'WELCOME',
      },
    });

    await logActivity({
      userId: user.id,
      action: 'USER_REGISTER',
      entityType: 'USER',
      entityId: user.id,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
