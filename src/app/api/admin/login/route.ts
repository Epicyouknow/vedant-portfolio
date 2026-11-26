import { NextResponse } from 'next/server';
import { z } from 'zod';
import { validateAdminCredentials } from '@/lib/adminAuth';
import { recordAuditLog } from '@/lib/auditLog';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import {
  getRateLimitAsync,
  recordFailedAttemptAsync,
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
    const ip = getClientIp(request);

    // Distributed IP & Account Rate Limiting via @upstash/ratelimit
    const ipLimit = await checkRateLimit('login', ip);
    if (!ipLimit.success) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((ipLimit.reset - Date.now()) / 1000)) } }
      );
    }

    const accountLimit = await checkRateLimit('login', cleanEmail);
    if (!accountLimit.success) {
      return NextResponse.json(
        { success: false, error: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((accountLimit.reset - Date.now()) / 1000)) } }
      );
    }

    // Check progressive 6-hour lockout ladder
    const currentRate = await getRateLimitAsync(cleanEmail);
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
      const updatedLimit = await recordFailedAttemptAsync(cleanEmail);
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
          details: `Failed password login attempt for ${cleanEmail} from ${ip}.`,
        });
      } catch (e) {
        console.error('Audit logging error:', e);
      }

      return NextResponse.json(
        { success: false, error: errorMsg },
        { status: 401 }
      );
    }

    const city = request.headers.get('x-vercel-ip-city') || '';
    const country = request.headers.get('x-vercel-ip-country') || '';
    const location = [city, country].filter(Boolean).join(', ') || 'Local / Network';
    const userAgent = request.headers.get('user-agent') || 'Browser';

    // 2-FACTOR AUTHENTICATION: ALL logins must go through hashed OTP verification
    const otp = await generateOtp(cleanEmail);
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
