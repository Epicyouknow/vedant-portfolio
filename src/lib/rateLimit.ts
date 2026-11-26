import { Ratelimit } from '@upstash/ratelimit';
import { redis } from './redis';

export type RateLimitAction = 'login' | 'otp_verify' | 'otp_request' | 'inquiry' | 'ai_generate';

interface RateLimitConfig {
  requests: number;
  window: `${number} ${'s' | 'm' | 'h' | 'd'}`;
  windowMs: number;
}

const ACTION_CONFIGS: Record<RateLimitAction, RateLimitConfig> = {
  login: { requests: 5, window: '15 m', windowMs: 15 * 60 * 1000 },
  otp_verify: { requests: 5, window: '10 m', windowMs: 10 * 60 * 1000 },
  otp_request: { requests: 5, window: '10 m', windowMs: 10 * 60 * 1000 },
  inquiry: { requests: 5, window: '10 m', windowMs: 10 * 60 * 1000 },
  ai_generate: { requests: 5, window: '10 m', windowMs: 10 * 60 * 1000 },
};

const isRedisConfigured = Boolean(
  (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
  (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)
);

// Memory cache fallback for development environment without Upstash Redis credentials
const memoryCache = new Map<string, { count: number; resetAt: number }>();

function checkMemoryLimit(
  key: string,
  limit: number,
  windowMs: number
): { success: boolean; remaining: number; reset: number } {
  const now = Date.now();
  const entry = memoryCache.get(key);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + windowMs;
    memoryCache.set(key, { count: 1, resetAt });
    return { success: true, remaining: limit - 1, reset: resetAt };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0, reset: entry.resetAt };
  }

  entry.count += 1;
  return { success: true, remaining: limit - entry.count, reset: entry.resetAt };
}

// Lazy instances of Upstash Ratelimiters
const ratelimiters: Partial<Record<RateLimitAction, Ratelimit>> = {};

function getRatelimiter(action: RateLimitAction): Ratelimit {
  if (!ratelimiters[action]) {
    const cfg = ACTION_CONFIGS[action];
    ratelimiters[action] = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(cfg.requests, cfg.window),
      prefix: `vedantverse:ratelimit:${action}`,
      analytics: false,
    });
  }
  return ratelimiters[action]!;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Apply rate limiting to an incoming request identifier (IP address, email, or user token).
 * Uses distributed Upstash Redis via @upstash/ratelimit.
 * In development without active Redis credentials, transparently falls back to local sliding window.
 */
export async function checkRateLimit(
  action: RateLimitAction,
  identifier: string
): Promise<RateLimitResult> {
  const cleanId = (identifier || 'anonymous').trim().toLowerCase();
  const cfg = ACTION_CONFIGS[action];

  if (isRedisConfigured) {
    try {
      const limiter = getRatelimiter(action);
      const res = await limiter.limit(cleanId);
      return {
        success: res.success,
        limit: res.limit,
        remaining: res.remaining,
        reset: res.reset,
      };
    } catch (err) {
      console.error(`Upstash Ratelimit error for ${action}:`, err);
      // In production fail closed if Redis fails
      if (process.env.NODE_ENV === 'production') {
        return {
          success: false,
          limit: cfg.requests,
          remaining: 0,
          reset: Date.now() + cfg.windowMs,
        };
      }
    }
  }

  // Local development fallback
  const memRes = checkMemoryLimit(`${action}:${cleanId}`, cfg.requests, cfg.windowMs);
  return {
    success: memRes.success,
    limit: cfg.requests,
    remaining: memRes.remaining,
    reset: memRes.reset,
  };
}

/**
 * Helper to safely extract client IP from incoming Next.js Request headers.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  return forwardedFor || realIp || '127.0.0.1';
}
