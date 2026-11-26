import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyOtp, getRateLimit } from '@/lib/securityStore';
import { getAdminUserByEmail, createSessionToken, ADMIN_COOKIE_NAME } from '@/lib/adminAuth';
import { recordAuditLog } from '@/lib/auditLog';
import { sendAdminLoginNotification } from '@/lib/notifications';

const verifyOtpSchema = z.object({
  email: z.string().email().max(255),
  code: z.string().regex(/^\d{4}$/, 'Must be a 4-digit code'),
  rememberMe: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parseResult = verifyOtpSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 4-digit verification code.' },
        { status: 400 }
      );
    }

    const { email, code, rememberMe = false } = parseResult.data;
    const cleanEmail = email.trim().toLowerCase();

    const verification = verifyOtp(cleanEmail, code);

    if (!verification.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired verification code.' },
        { status: 401 }
      );
    }

    // Code is valid! Get authorized admin user
    const user = getAdminUserByEmail(cleanEmail);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Account not authorized.' },
        { status: 403 }
      );
    }

    // Short expiry: 24 hours if rememberMe, 2 hours if single session
    const durationHours = rememberMe ? 24 : 2;
    const sessionToken = await createSessionToken(user, durationHours);

    // Request metadata
    const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
    const realIp = request.headers.get('x-real-ip');
    const ip = forwardedFor || realIp || '127.0.0.1';
    const city = request.headers.get('x-vercel-ip-city') || '';
    const country = request.headers.get('x-vercel-ip-country') || '';
    const location = [city, country].filter(Boolean).join(', ') || 'Local / Network';
    const userAgent = request.headers.get('user-agent') || 'Browser';

    // Record Audit Log (safe: no passwords, no tokens, no OTPs)
    try {
      recordAuditLog({
        action: 'Verified OTP Admin Login',
        category: 'access',
        targetType: 'auth',
        targetTitle: 'Admin Command Centre',
        user: user.name,
        userEmail: user.email,
        userRole: user.role,
        details: `Successful OTP authentication for ${user.email} from ${ip} (${location}). Expiry: ${durationHours}h.`,
      });
    } catch (e) {
      console.error('Audit logging error:', e);
    }

    // Dispatch login alert notification
    sendAdminLoginNotification({
      user,
      ip,
      userAgent,
      location,
    }).catch((err) => console.error('Login alert dispatch error:', err));

    const response = NextResponse.json({
      success: true,
      user,
      message: `Welcome back, ${user.name}!`,
    });

    // Set secure HTTP-only cookie with sameSite=strict and short expiry
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: durationHours * 60 * 60,
    });

    return response;
  } catch (error: any) {
    console.error('OTP verify error:', error);
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
