import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * OWASP A01:2025 (Broken Access Control) & A05:2025 (Injection) Edge Middleware:
 * - Blocks path traversal & null-byte payloads in URLs
 * - Enforces same-origin CSRF protection on all mutating /api/v1/* requests
 * - Protects /admin page routes when no session cookie is present
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Block obvious path traversal / null-byte injection attempts
  if (pathname.includes('..') || pathname.includes('%00')) {
    return NextResponse.json({ error: 'Invalid request path' }, { status: 400 });
  }

  // 2. CSRF Origin/Host check on mutating API calls
  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(req.method)) {
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json({ error: 'Cross-origin request blocked' }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: 'Invalid origin header' }, { status: 403 });
      }
    }
  }

  // 3. Require session cookie for /admin page route (RBAC still verified server-side!)
  if (pathname.startsWith('/admin')) {
    const token = req.cookies.get('dp_session')?.value;
    if (!token) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/admin/:path*'],
};
