import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { RateLimitData, RATE_LIMIT_TIERS, MonitoredAccount } from './securityTypes';
import { redis } from './redis';

export type { RateLimitData, MonitoredAccount };
export { RATE_LIMIT_TIERS };

interface StoredOtpData {
  hashedCode: string;
  email: string;
  attemptsRemaining: number;
  maxAttempts: number;
  createdAt: number;
  expiresAt: number;
}

const isRedisConfigured = Boolean(
  (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
  (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)
);

// Memory fallback for local development when Redis credentials are not configured
const memoryRateLimitCache: Record<string, RateLimitData> = {};
const memoryOtpCache: Record<string, StoredOtpData> = {};

export function getInitialLimit(): RateLimitData {
  return {
    stage: 1,
    attemptsRemaining: 5,
    maxAttempts: 5,
    isLocked: false,
    lockoutExpiry: null,
    isBlocked: false,
  };
}

/**
 * Fetch rate limit status for an email account.
 */
export async function getRateLimitAsync(rawEmail: string): Promise<RateLimitData> {
  const key = rawEmail.trim().toLowerCase();

  if (isRedisConfigured) {
    try {
      const data = await redis.get<RateLimitData>(`vedantverse:ratelimit_state:${key}`);
      if (data) {
        if (data.isLocked && data.lockoutExpiry && Date.now() >= data.lockoutExpiry) {
          if (data.stage < 5) {
            const nextStage = (data.stage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
            const max = RATE_LIMIT_TIERS[nextStage].maxAttempts;
            const updated: RateLimitData = {
              stage: nextStage,
              maxAttempts: max,
              attemptsRemaining: max,
              isLocked: false,
              lockoutExpiry: null,
              isBlocked: false,
            };
            await redis.set(`vedantverse:ratelimit_state:${key}`, updated, { ex: 30 * 3600 });
            return updated;
          } else if (data.stage === 5) {
            const updated: RateLimitData = {
              stage: 6,
              maxAttempts: 0,
              attemptsRemaining: 0,
              isLocked: true,
              lockoutExpiry: null,
              isBlocked: true,
            };
            await redis.set(`vedantverse:ratelimit_state:${key}`, updated, { ex: 30 * 3600 });
            return updated;
          }
        }
        return data;
      }
    } catch (err) {
      console.error('Redis getRateLimit error:', err);
    }
  }

  // Memory fallback
  const current = memoryRateLimitCache[key] || getInitialLimit();
  if (current.isLocked && current.lockoutExpiry && Date.now() >= current.lockoutExpiry) {
    if (current.stage < 5) {
      const nextStage = (current.stage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      const max = RATE_LIMIT_TIERS[nextStage].maxAttempts;
      const updated: RateLimitData = {
        stage: nextStage,
        maxAttempts: max,
        attemptsRemaining: max,
        isLocked: false,
        lockoutExpiry: null,
        isBlocked: false,
      };
      memoryRateLimitCache[key] = updated;
      return updated;
    } else if (current.stage === 5) {
      const updated: RateLimitData = {
        stage: 6,
        maxAttempts: 0,
        attemptsRemaining: 0,
        isLocked: true,
        lockoutExpiry: null,
        isBlocked: true,
      };
      memoryRateLimitCache[key] = updated;
      return updated;
    }
  }
  return current;
}

// Synchronous wrapper for backwards compatibility
export function getRateLimit(rawEmail: string): RateLimitData {
  const key = rawEmail.trim().toLowerCase();
  return memoryRateLimitCache[key] || getInitialLimit();
}

/**
 * Record a failed attempt and advance the lockout ladder.
 */
export async function recordFailedAttemptAsync(rawEmail: string): Promise<RateLimitData> {
  const key = rawEmail.trim().toLowerCase();
  const current = await getRateLimitAsync(key);

  if (current.isBlocked) return current;

  const remaining = current.attemptsRemaining - 1;
  let updated: RateLimitData;

  if (remaining > 0) {
    updated = {
      ...current,
      attemptsRemaining: remaining,
      lastAttemptAt: Date.now(),
    };
  } else {
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    if (current.stage < 5) {
      updated = {
        ...current,
        attemptsRemaining: 0,
        isLocked: true,
        lockoutExpiry: Date.now() + SIX_HOURS_MS,
        isBlocked: false,
        lastAttemptAt: Date.now(),
      };
    } else {
      updated = {
        stage: 6,
        maxAttempts: 0,
        attemptsRemaining: 0,
        isLocked: true,
        lockoutExpiry: null,
        isBlocked: true,
        lastAttemptAt: Date.now(),
      };
    }
  }

  if (isRedisConfigured) {
    try {
      await redis.set(`vedantverse:ratelimit_state:${key}`, updated, { ex: 30 * 3600 });
    } catch (err) {
      console.error('Redis save rateLimit error:', err);
    }
  }

  memoryRateLimitCache[key] = updated;
  return updated;
}

export function recordFailedAttempt(rawEmail: string): RateLimitData {
  const key = rawEmail.trim().toLowerCase();
  const current = getRateLimit(key);
  if (current.isBlocked) return current;

  const remaining = current.attemptsRemaining - 1;
  let updated: RateLimitData;
  if (remaining > 0) {
    updated = { ...current, attemptsRemaining: remaining, lastAttemptAt: Date.now() };
  } else {
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    if (current.stage < 5) {
      updated = { ...current, attemptsRemaining: 0, isLocked: true, lockoutExpiry: Date.now() + SIX_HOURS_MS, isBlocked: false, lastAttemptAt: Date.now() };
    } else {
      updated = { stage: 6, maxAttempts: 0, attemptsRemaining: 0, isLocked: true, lockoutExpiry: null, isBlocked: true, lastAttemptAt: Date.now() };
    }
  }
  memoryRateLimitCache[key] = updated;
  return updated;
}

export async function resetRateLimitAsync(rawEmail: string): Promise<RateLimitData> {
  const key = rawEmail.trim().toLowerCase();
  const initial = getInitialLimit();

  if (isRedisConfigured) {
    try {
      await redis.del(`vedantverse:ratelimit_state:${key}`);
    } catch (err) {
      console.error('Redis resetRateLimit error:', err);
    }
  }

  memoryRateLimitCache[key] = initial;
  return initial;
}

export function resetRateLimit(rawEmail: string): RateLimitData {
  const key = rawEmail.trim().toLowerCase();
  const initial = getInitialLimit();
  memoryRateLimitCache[key] = initial;
  return initial;
}

export async function fastForwardLockoutAsync(rawEmail: string): Promise<RateLimitData> {
  const key = rawEmail.trim().toLowerCase();
  const current = await getRateLimitAsync(key);

  let updated: RateLimitData;
  if (current.stage < 5) {
    const nextStage = (current.stage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
    const max = RATE_LIMIT_TIERS[nextStage].maxAttempts;
    updated = {
      stage: nextStage,
      maxAttempts: max,
      attemptsRemaining: max,
      isLocked: false,
      lockoutExpiry: null,
      isBlocked: false,
    };
  } else {
    updated = {
      stage: 6,
      maxAttempts: 0,
      attemptsRemaining: 0,
      isLocked: true,
      lockoutExpiry: null,
      isBlocked: true,
    };
  }

  if (isRedisConfigured) {
    try {
      await redis.set(`vedantverse:ratelimit_state:${key}`, updated, { ex: 30 * 3600 });
    } catch (err) {
      console.error('Redis fastForwardLockout error:', err);
    }
  }
  memoryRateLimitCache[key] = updated;
  return updated;
}

export function fastForwardLockout(rawEmail: string): RateLimitData {
  const key = rawEmail.trim().toLowerCase();
  const current = getRateLimit(key);
  let updated: RateLimitData;
  if (current.stage < 5) {
    const nextStage = (current.stage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
    const max = RATE_LIMIT_TIERS[nextStage].maxAttempts;
    updated = { stage: nextStage, maxAttempts: max, attemptsRemaining: max, isLocked: false, lockoutExpiry: null, isBlocked: false };
  } else {
    updated = { stage: 6, maxAttempts: 0, attemptsRemaining: 0, isLocked: true, lockoutExpiry: null, isBlocked: true };
  }
  memoryRateLimitCache[key] = updated;
  return updated;
}

export function adminUnlock(rawEmail: string): RateLimitData {
  return resetRateLimit(rawEmail);
}

export async function adminUnlockAsync(rawEmail: string): Promise<RateLimitData> {
  return resetRateLimitAsync(rawEmail);
}

export function getMonitoredAccounts(): { email: string; name: string; rateLimit: RateLimitData }[] {
  const accounts = [
    { email: 'contactvedantverse@gmail.com', name: 'Vedant Tiwari (Owner Gmail)' },
    { email: 'owner@vedantverse.in', name: 'Vedant Tiwari (Owner Domain)' },
    { email: 'partner@vedantverse.in', name: 'Co-Managing Partner' },
  ];

  return accounts.map(acc => ({
    email: acc.email,
    name: acc.name,
    rateLimit: getRateLimit(acc.email),
  }));
}

/**
 * Generate 4-digit numeric OTP and store HASHED in Redis with a 10-minute TTL
 * and max 5-attempt counter.
 */
export async function generateOtp(rawEmail: string): Promise<string> {
  const key = rawEmail.trim().toLowerCase();
  // Cryptographically secure 4-digit code between 1000 and 9999
  const code = crypto.randomInt(1000, 10000).toString();
  const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
  const now = Date.now();
  const expiresAt = now + 10 * 60 * 1000; // 10 minutes (600 seconds)

  const otpData: StoredOtpData = {
    hashedCode,
    email: key,
    attemptsRemaining: 5,
    maxAttempts: 5,
    createdAt: now,
    expiresAt,
  };

  if (isRedisConfigured) {
    try {
      await redis.set(`vedantverse:otp:${key}`, JSON.stringify(otpData), { ex: 600 });
      // Alias sync for owner domain <-> gmail
      if (key === 'owner@vedantverse.in' || key === 'contactvedantverse@gmail.com') {
        await redis.set(`vedantverse:otp:contactvedantverse@gmail.com`, JSON.stringify(otpData), { ex: 600 });
        await redis.set(`vedantverse:otp:owner@vedantverse.in`, JSON.stringify(otpData), { ex: 600 });
      }
    } catch (err) {
      console.error('Redis save OTP error:', err);
    }
  }

  // Memory fallback for local dev
  memoryOtpCache[key] = otpData;
  if (key === 'owner@vedantverse.in' || key === 'contactvedantverse@gmail.com') {
    memoryOtpCache['contactvedantverse@gmail.com'] = otpData;
    memoryOtpCache['owner@vedantverse.in'] = otpData;
  }

  return code;
}

/**
 * Verify provided 4-digit OTP using timing-safe comparison.
 * Enforces hashed comparison, short TTL expiration, and decrements max-attempts counter.
 */
export async function verifyOtp(
  rawEmail: string,
  providedCode: string
): Promise<{ success: boolean; error?: string }> {
  const key = rawEmail.trim().toLowerCase();
  const cleanCode = providedCode.trim();

  const rate = await getRateLimitAsync(key);
  if (rate.isBlocked) {
    return { success: false, error: 'Account access blocked due to excessive failed attempts.' };
  }
  if (rate.isLocked) {
    return { success: false, error: 'Account temporarily locked. Please try again later.' };
  }

  let stored: StoredOtpData | null = null;

  if (isRedisConfigured) {
    try {
      const raw = await redis.get<string | StoredOtpData>(`vedantverse:otp:${key}`);
      if (raw) {
        stored = typeof raw === 'string' ? JSON.parse(raw) : raw;
      }
      if (!stored && (key === 'owner@vedantverse.in' || key === 'contactvedantverse@gmail.com')) {
        const aliasRaw = await redis.get<string | StoredOtpData>(`vedantverse:otp:contactvedantverse@gmail.com`);
        if (aliasRaw) {
          stored = typeof aliasRaw === 'string' ? JSON.parse(aliasRaw) : aliasRaw;
        }
      }
    } catch (err) {
      console.error('Redis fetch OTP error:', err);
    }
  }

  if (!stored) {
    stored = memoryOtpCache[key] || null;
    if (!stored && (key === 'owner@vedantverse.in' || key === 'contactvedantverse@gmail.com')) {
      stored = memoryOtpCache['contactvedantverse@gmail.com'] || memoryOtpCache['owner@vedantverse.in'] || null;
    }
  }

  if (!stored || Date.now() > stored.expiresAt) {
    return { success: false, error: 'Verification code is invalid or expired.' };
  }

  if (stored.attemptsRemaining <= 0) {
    // Delete exhausted OTP
    if (isRedisConfigured) {
      await redis.del(`vedantverse:otp:${key}`).catch(() => null);
    }
    delete memoryOtpCache[key];
    return { success: false, error: 'Verification code attempts exhausted. Please request a new code.' };
  }

  // Decrement attempt counter
  stored.attemptsRemaining -= 1;

  // Hash candidate code using SHA-256
  const candidateHash = crypto.createHash('sha256').update(cleanCode).digest('hex');

  // Timing-safe comparison (crypto.timingSafeEqual)
  const bufA = Buffer.from(stored.hashedCode, 'utf8');
  const bufB = Buffer.from(candidateHash, 'utf8');
  const isMatch = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);

  if (isMatch) {
    // Single-use: immediately delete OTP from Redis & memory
    if (isRedisConfigured) {
      await Promise.all([
        redis.del(`vedantverse:otp:${key}`),
        redis.del(`vedantverse:otp:contactvedantverse@gmail.com`),
        redis.del(`vedantverse:otp:owner@vedantverse.in`),
      ]).catch(() => null);
    }
    delete memoryOtpCache[key];
    delete memoryOtpCache['contactvedantverse@gmail.com'];
    delete memoryOtpCache['owner@vedantverse.in'];

    // Reset rate limits on successful authentication
    await resetRateLimitAsync(key);
    await resetRateLimitAsync('contactvedantverse@gmail.com');
    await resetRateLimitAsync('owner@vedantverse.in');

    return { success: true };
  }

  // Code did NOT match
  if (stored.attemptsRemaining <= 0) {
    if (isRedisConfigured) {
      await redis.del(`vedantverse:otp:${key}`).catch(() => null);
    }
    delete memoryOtpCache[key];
  } else {
    // Update attempts remaining in Redis with remaining TTL
    const remainingSeconds = Math.max(1, Math.floor((stored.expiresAt - Date.now()) / 1000));
    if (isRedisConfigured) {
      try {
        await redis.set(`vedantverse:otp:${key}`, JSON.stringify(stored), { ex: remainingSeconds });
      } catch (err) {
        console.error('Redis update OTP attempts error:', err);
      }
    }
    memoryOtpCache[key] = stored;
  }

  await recordFailedAttemptAsync(key);
  return {
    success: false,
    error: 'Invalid verification code.',
  };
}

/**
 * Dispatches real OTP to contactvedantverse@gmail.com and Telegram Bot @Vedantversebot
 */
export async function dispatchSecurityOtp(params: {
  email: string;
  otp: string;
  ip?: string;
  userAgent?: string;
  location?: string;
}): Promise<{ emailSent: boolean; telegramSent: boolean; error?: string }> {
  const { email, otp, ip = '127.0.0.1', userAgent = 'Browser', location = 'Local / Network' } = params;
  const istTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  let device = 'Desktop / Browser';
  if (/android/i.test(userAgent)) device = 'Android Mobile';
  else if (/iphone|ipad|ipod/i.test(userAgent)) device = 'iPhone / iOS';
  else if (/macintosh/i.test(userAgent)) device = 'macOS Desktop';
  else if (/windows/i.test(userAgent)) device = 'Windows PC';

  const targetEmail = 'contactvedantverse@gmail.com';
  let emailSent = false;
  let telegramSent = false;
  let errorMsg = '';

  // 1. Send via Gmail Nodemailer SMTP
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const gmailUser = process.env.GMAIL_USER || targetEmail;

  if (gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
        tls: {
          rejectUnauthorized: false,
        },
      });

      const subject = `🔐 ${otp} is your VedantVerse Admin Security Verification Code`;

      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Security OTP: ${otp}</title>
</head>
<body style="margin: 0; padding: 32px 14px; background-color: #F5F2EA; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #191919; -webkit-font-smoothing: antialiased;">
  <div style="max-width: 540px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E6E0D7; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(48, 40, 29, 0.06);">
    
    <!-- Header -->
    <div style="padding: 20px 26px; border-bottom: 1px solid #EFECE6; background-color: #191919;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="left" valign="middle">
            <table cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="30" height="30" style="background-color: #D94035; border-radius: 8px; text-align: center; vertical-align: middle;">
                  <span style="color: #FFFFFF; font-size: 16px; font-weight: 900; line-height: 30px; font-family: sans-serif;">V</span>
                </td>
                <td style="padding-left: 12px;" valign="middle">
                  <div style="font-size: 13px; font-weight: 800; letter-spacing: 1px; color: #FFFFFF; text-transform: uppercase;">VEDANTVERSE</div>
                  <div style="font-size: 10px; font-weight: 600; letter-spacing: 0.8px; color: #A9A69F; text-transform: uppercase;">CMS COMMAND CENTRE &bull; 2FA SECURITY</div>
                </td>
              </tr>
            </table>
          </td>
          <td align="right" valign="middle">
            <span style="display: inline-block; background-color: rgba(217, 64, 53, 0.15); color: #ED463B; border: 1px solid rgba(217, 64, 53, 0.3); border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 800; font-family: monospace;">
              HIGH PRIORITY
            </span>
          </td>
        </tr>
      </table>
    </div>

    <!-- Body -->
    <div style="padding: 28px 26px;">
      <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #D94035; margin-bottom: 6px; font-family: monospace;">
        SINGLE-USE AUTHORIZATION CODE
      </div>
      <h1 style="font-size: 22px; font-weight: 800; color: #191919; letter-spacing: -0.5px; margin: 0 0 12px; line-height: 1.2;">
        Your 4-Digit Security Code
      </h1>
      <p style="font-size: 13px; color: #77736D; margin: 0 0 24px; line-height: 1.5;">
        You are signing in to the <strong>VedantVerse Admin Console</strong> for <code>${email}</code>. Enter this 4-digit OTP to complete your authorization.
      </p>

      <!-- OTP Display Box -->
      <div style="background: #FAF8F5; border: 2px dashed #D94035; border-radius: 14px; padding: 22px 16px; text-align: center; margin-bottom: 24px;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #77736D; margin-bottom: 8px;">
          AUTHENTICATION CODE
        </div>
        <div style="font-size: 44px; font-weight: 900; letter-spacing: 18px; color: #191919; font-family: monospace; padding-left: 18px;">
          ${otp}
        </div>
        <div style="font-size: 11px; color: #D94035; font-weight: 700; margin-top: 10px;">
          ⏱️ Valid for 10 minutes &bull; Single use only
        </div>
      </div>

      <!-- Security Metadata Table -->
      <div style="background-color: #F8F6F1; border: 1px solid #EAE5DC; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px;">
        <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #8C877E; margin-bottom: 8px;">
          REQUEST DETAILS
        </div>
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 12px;">
          <tr>
            <td style="padding: 4px 0; color: #77736D;">Time:</td>
            <td style="padding: 4px 0; color: #191919; font-weight: 600; font-family: monospace;">${istTime} IST</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #77736D;">IP Address:</td>
            <td style="padding: 4px 0; color: #191919; font-weight: 600; font-family: monospace;">${ip}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #77736D;">Device:</td>
            <td style="padding: 4px 0; color: #191919; font-weight: 600;">${device}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #77736D;">Location:</td>
            <td style="padding: 4px 0; color: #191919; font-weight: 600;">${location}</td>
          </tr>
        </table>
      </div>

      <p style="font-size: 11px; color: #9E9A92; margin: 0; line-height: 1.5;">
        🔒 <strong>Enterprise Rate Limiting Active:</strong> Progressive 6-hour lockout ladder safeguards this account against brute force attacks. Never share this OTP with anyone.
      </p>
    </div>

    <!-- Footer -->
    <div style="background-color: #F8F6F1; border-top: 1px solid #EFECE6; padding: 14px 26px; text-align: center; font-size: 11px; color: #77736D;">
      Dispatched directly to <strong>contactvedantverse@gmail.com</strong> &bull; VedantVerse CMS Command Centre
    </div>
  </div>
</body>
</html>
      `.trim();

      await transporter.sendMail({
        from: `"VedantVerse Security" <${gmailUser}>`,
        to: targetEmail,
        subject,
        html: htmlContent,
      });
      emailSent = true;
    } catch (err: any) {
      console.error('Nodemailer OTP dispatch error:', err);
      errorMsg = err?.message || 'Email delivery failed';
    }
  }

  // 2. Send via Telegram Bot (@Vedantversebot)
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (token && chatId) {
    try {
      const telegramText = `
🔐 <b>VEDANTVERSE ADMIN OTP CODE</b>
━━━━━━━━━━━━━━━━━━
🔑 <b>Security Code:</b> <code>${otp}</code>
👤 <b>Account:</b> <code>${email}</code>
⏱️ <b>Expires:</b> 10 Minutes (${istTime} IST)
🌐 <b>IP:</b> <code>${ip}</code>
📱 <b>Device:</b> ${device}
━━━━━━━━━━━━━━━━━━
<i>CMS Command Centre • 6-Hour Progressive Engine Active</i>
      `.trim();

      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: telegramText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(4500),
      });

      if (res.ok) {
        telegramSent = true;
      }
    } catch (err: any) {
      console.error('Telegram OTP dispatch error:', err);
    }
  }

  return { emailSent, telegramSent, error: errorMsg || undefined };
}
