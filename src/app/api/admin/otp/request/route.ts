import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateOtp, getRateLimitAsync, dispatchSecurityOtp } from '@/lib/securityStore';
import { getAdminUserByEmail } from '@/lib/adminAuth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

const otpRequestSchema = z.object({
  email: z.string().email().max(255),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const parseResult = otpRequestSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format.' },
        { status: 400 }
      );
    }

    const email = parseResult.data.email.trim().toLowerCase();
    const ip = getClientIp(request);

    // Apply distributed rate limiting via @upstash/ratelimit
    const ipLimit = await checkRateLimit('otp_request', ip);
    if (!ipLimit.success) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((ipLimit.reset - Date.now()) / 1000)) } }
      );
    }

    const emailLimit = await checkRateLimit('otp_request', email);
    if (!emailLimit.success) {
      return NextResponse.json(
        { success: false, error: 'Too many OTP requests. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((emailLimit.reset - Date.now()) / 1000)) } }
      );
    }

    // Check rate limit status
    const rateLimit = await getRateLimitAsync(email);
    if (rateLimit.isBlocked) {
      return NextResponse.json({
        success: false,
        error: 'Account access blocked due to excessive failed attempts.',
        rateLimit,
      }, { status: 423 });
    }

    if (rateLimit.isLocked) {
      return NextResponse.json({
        success: false,
        error: 'Account temporarily locked. Please try again later.',
        rateLimit,
      }, { status: 429 });
    }

    // Verify authorized user
    const user = getAdminUserByEmail(email);
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'Email is not recognized as an authorized administrator.',
      }, { status: 403 });
    }

    // Generate real hashed 4-digit numeric OTP stored with short TTL in Redis
    const otp = await generateOtp(email);

    // Extract request details
    const city = request.headers.get('x-vercel-ip-city') || '';
    const country = request.headers.get('x-vercel-ip-country') || '';
    const location = [city, country].filter(Boolean).join(', ') || 'Local / Network';
    const userAgent = request.headers.get('user-agent') || 'Browser';

    // Dispatch real email and telegram
    const dispatchResult = await dispatchSecurityOtp({
      email,
      otp,
      ip,
      userAgent,
      location,
    });

    const maskedEmail = 'contactvedantverse@gmail.com'.replace(/(^.{2})(.*)(@.*$)/, '$1••••••$3');

    return NextResponse.json({
      success: true,
      message: '4-digit OTP dispatched to authorized email and Telegram.',
      targetEmail: 'contactvedantverse@gmail.com',
      maskedEmail,
      rateLimit,
      emailSent: dispatchResult.emailSent,
      telegramSent: dispatchResult.telegramSent,
    });
  } catch (error: any) {
    console.error('OTP request error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to dispatch security code. Please try again.',
    }, { status: 500 });
  }
}
