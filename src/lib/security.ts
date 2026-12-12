import { NextResponse } from 'next/server';

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

/**
 * OWASP A06/A07:2025 — Sliding-window rate limiter to stop brute-force,
 * credential stuffing, wallet abuse, and TTS/API flooding.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  // Periodic cleanup to keep memory bounded
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, remaining: maxRequests - existing.count, retryAfterSec: 0 };
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

/**
 * OWASP A05:2025 — Strictly validate external URLs to http/https only (blocks javascript: XSS).
 */
export function sanitizeSafeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * OWASP A08:2025 — Verify PDF magic header (%PDF-) on uploaded files so disguised
 * HTML/SVG/executable payloads cannot be stored as PDFs.
 */
export function isValidPdfMagicBytes(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

/**
 * OWASP A10:2025 — Safe error response helper that logs internally without leaking
 * stack traces, SQL errors, or internal structure to clients.
 */
export function safeApiError(
  context: string,
  err: unknown,
  publicMessage = 'An unexpected error occurred. Please try again.',
  status = 500
) {
  console.error(`[SECURITY/API] ${context}:`, err instanceof Error ? err.message : err);
  return NextResponse.json({ error: publicMessage }, { status });
}
