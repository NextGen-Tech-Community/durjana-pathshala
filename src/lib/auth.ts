import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { UserRole } from '@prisma/client';

export const SESSION_COOKIE_NAME = 'dp_session';

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || 'durjana-pathshala-dev-secret-change-in-prod-32chars';
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.email || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role: payload.role as UserRole,
      name: String(payload.name || ''),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      preferredLanguage: true,
      status: true,
      createdAt: true,
      subscriptions: {
        where: {
          status: 'ACTIVE',
          endDate: { gt: new Date() },
        },
        include: { plan: true },
        orderBy: { endDate: 'desc' },
        take: 1,
      },
    },
  });

  if (!user || user.status === 'BLOCKED') return null;

  return {
    ...user,
    activeSubscription: user.subscriptions[0] ?? null,
    isAdmin: user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'EDITOR',
    hasActiveSubscription: Boolean(user.subscriptions[0]),
  };
}

export function isAdminRole(role?: UserRole | string | null): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'EDITOR';
}

export async function checkUserBookAccess(
  userId: string | null | undefined,
  book: { id: string; bookType: 'FREE' | 'PREMIUM'; isDownloadable: boolean },
  userRole?: UserRole | null
) {
  // Admins always have online read access (PDF downloads disabled site-wide)
  if (isAdminRole(userRole)) {
    return { canRead: true, canDownload: false, reason: 'admin' as const };
  }

  // Free books
  if (book.bookType === 'FREE') {
    const guestReadSetting = await prisma.siteSetting.findUnique({
      where: { key: 'allow_guest_free_read' },
    });
    const allowGuest = guestReadSetting ? guestReadSetting.value !== 'false' : true;
    if (!userId && !allowGuest) {
      return { canRead: false, canDownload: false, reason: 'login_required' as const };
    }
    return { canRead: true, canDownload: false, reason: 'free' as const };
  }

  // Premium book requires logged-in user + active subscription or individual book purchase
  if (!userId) {
    return { canRead: false, canDownload: false, reason: 'subscription_required' as const };
  }

  const [activeSub, bookPayment] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        endDate: { gt: new Date() },
      },
    }),
    prisma.payment.findFirst({
      where: {
        userId,
        bookId: book.id,
        status: { in: ['APPROVED', 'COMPLETED'] },
      },
    }),
  ]);

  if (activeSub || bookPayment) {
    return {
      canRead: true,
      canDownload: false,
      reason: activeSub ? ('subscription' as const) : ('purchased' as const),
    };
  }

  return { canRead: false, canDownload: false, reason: 'subscription_required' as const };
}

export async function checkUserPremiumAccess(userId: string | null | undefined, userRole?: UserRole | null) {
  if (isAdminRole(userRole)) return true;
  if (!userId) return false;
  const activeSub = await prisma.subscription.findFirst({
    where: {
      userId,
      status: 'ACTIVE',
      endDate: { gt: new Date() },
    },
  });
  return Boolean(activeSub);
}
