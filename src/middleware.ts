import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_COOKIE_NAME = 'vedant_admin_session';

/**
 * Constant-time string comparison to prevent timing attacks.
 */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Cryptographically verify session token at the Edge using Web Crypto API.
 */
async function verifyEdgeToken(token: string, secret: string): Promise<boolean> {
  if (!token || !secret || secret.trim().length < 32) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [base64Payload, providedSig] = parts;

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret.trim()),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, enc.encode(base64Payload));
    const expectedSig = Array.from(new Uint8Array(signature))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    if (!constantTimeEqual(providedSig, expectedSig)) {
      return false;
    }

    // Decode base64url payload
    const base64 = base64Payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = atob(base64);
    const payload = JSON.parse(jsonStr);

    if (!payload.expiresAt || typeof payload.expiresAt !== 'number' || Date.now() > payload.expiresAt) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if ((pathname.startsWith('/clients/') || pathname.startsWith('/blog/')) && pathname.includes('&')) {
    const cleanPath = pathname.slice(0, pathname.indexOf('&'));
    if (cleanPath && cleanPath !== pathname) {
      return NextResponse.redirect(new URL(cleanPath, request.url), 301);
    }
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const secret = process.env.ADMIN_AUTH_SECRET || '';
    const isValid = sessionCookie ? await verifyEdgeToken(sessionCookie, secret) : false;

    // Login page handling:
    if (pathname === '/admin/login') {
      const isReauth =
        request.nextUrl.searchParams.get('reauth') === '1' ||
        request.nextUrl.searchParams.get('switch') === '1';
      if (!isReauth && isValid) {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      }
      return NextResponse.next();
    }

    // Protected admin route handling:
    if (!isValid) {
      const loginUrl = new URL('/admin/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/clients/:path*', '/blog/:path*'],
};
