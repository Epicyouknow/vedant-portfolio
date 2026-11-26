import { NextResponse } from 'next/server';
import { verifyOtp } from '@/lib/securityStore';
import { requireAdmin } from '@/lib/requireAdmin';

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const { email = 'contactvedantverse@gmail.com', newPassword, otp } = body;
    const cleanEmail = email.trim().toLowerCase();

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json({
        success: false,
        error: 'Password must be at least 8 characters in length.',
      }, { status: 400 });
    }

    if (!otp) {
      return NextResponse.json({
        success: false,
        error: 'Authorization 4-digit OTP is required to set new password.',
      }, { status: 400 });
    }

    // Verify OTP
    const verification = await verifyOtp(cleanEmail, otp);
    if (!verification.success) {
      return NextResponse.json({
        success: false,
        error: 'Invalid authorization OTP. Verification failed.',
      }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      message: 'Master password must be updated in your environment configuration via ADMIN_PASSWORD_HASH.',
    });
  } catch (error: any) {
    console.error('Password setup error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to configure password.',
    }, { status: 500 });
  }
}
