import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, verifySessionToken, AdminUser } from './adminAuth';

export async function requireAdmin(
  request?: NextRequest | Request
): Promise<{ authorized: true; user: AdminUser } | { authorized: false; response: NextResponse }> {
  try {
    let token: string | undefined;

    if (request && 'cookies' in request && typeof (request as any).cookies?.get === 'function') {
      token = (request as NextRequest).cookies.get(ADMIN_COOKIE_NAME)?.value;
    } else {
      const cookieStore = await cookies();
      token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    }

    if (!token) {
      return {
        authorized: false,
        response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      };
    }

    const { valid, user } = await verifySessionToken(token);
    if (!valid || !user) {
      return {
        authorized: false,
        response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      };
    }

    return { authorized: true, user };
  } catch {
    return {
      authorized: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
}
