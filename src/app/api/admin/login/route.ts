import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateAdminCredentials } from '@/lib/adminAuth';
import { recordAuditLog } from '@/lib/auditLog';
import {
  getRateLimit,
  recordFailedAttempt,
  generateOtp,
  dispatchSecurityOtp,
} from '@/lib/securityStore';

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(255),
  rememberMe: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parseResult = loginSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password format.' },
        { status: 400 }
      );
    }

    const { email, password } = parseResult.data;
    const cleanEmail = email.trim().toLowerCase();

    // Check rate limit status
    const currentRate = getRateLimit(cleanEmail);
    if (currentRate.isBlocked) {
      return NextResponse.json(
        { success: false, error: 'Account access blocked due to excessive failed attempts.' },
        { status: 423 }
      );
    }

    if (currentRate.isLocked) {
      return NextResponse.json(
        { success: false, error: 'Account temporarily locked. Please try again later.' },
        { status: 429 }
      );
    }

    const authResult = await validateAdminCredentials(cleanEmail, password);

    if (!authResult.valid || !authResult.user) {
      const updatedLimit = recordFailedAttempt(cleanEmail);
      let errorMsg = 'Invalid credentials.';
      if (updatedLimit.isBlocked) {
        errorMsg = 'Account access blocked due to excessive failed attempts.';
      } else if (updatedLimit.isLocked) {
        errorMsg = 'Account temporarily locked. Please try again later.';
      }

      // Record failed audit log without leaking password
      try {
        recordAuditLog({
          action: 'Failed Login Attempt',
          category: 'access',
          targetType: 'auth',
          targetTitle: 'Admin Command Centre',
          user: 'Unknown / Suspicious',
          userEmail: cleanEmail,
          userRole: 'Viewer',
          details: `Failed password login attempt for ${cleanEmail}.`,
        });
      } catch (e) {
        console.error('Audit logging error:', e);
      }

      return NextResponse.json(
        { success: false, error: errorMsg },
        { status: 401 }
      );
    }

    const user = authResult.user;
    const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
    const realIp = request.headers.get('x-real-ip');
    const ip = forwardedFor || realIp || '127.0.0.1';
    const city = request.headers.get('x-vercel-ip-city') || '';
    const country = request.headers.get('x-vercel-ip-country') || '';
    const location = [city, country].filter(Boolean).join(', ') || 'Local / Network';
    const userAgent = request.headers.get('user-agent') || 'Browser';

    // 2-FACTOR AUTHENTICATION REQUIREMENT:
    // ALL logins must go through OTP verification. directLogin parameter is completely eliminated.
    const otp = generateOtp(cleanEmail);
    await dispatchSecurityOtp({
      email: cleanEmail,
      otp,
      ip,
      userAgent,
      location,
    });

    return NextResponse.json({
      success: true,
      requireOtp: true,
      email: cleanEmail,
      message: 'Verification code sent.',
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
