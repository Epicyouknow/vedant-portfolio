import bcrypt from 'bcryptjs';

export type AdminRole = 'Owner' | 'Admin' | 'Editor' | 'Blog Contributor' | 'Viewer';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  title?: string;
  avatar?: string;
  status: 'Active' | 'Invited' | 'Suspended';
  lastActive: string;
}

export interface AdminUserRecord extends AdminUser {
  passwordHash: string;
}

export const ADMIN_COOKIE_NAME = 'vedant_admin_session';

/**
 * Retrieve session secret from environment. Fails closed if missing or insecure.
 */
export function getSessionSecret(): string {
  const secret = process.env.ADMIN_AUTH_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error('ADMIN_AUTH_SECRET environment variable is missing or less than 32 characters.');
  }
  return secret.trim();
}

/**
 * Load admin users strictly from environment variables.
 * Never stores or returns plaintext credentials.
 */
export function getAuthorizedUsers(): AdminUserRecord[] {
  if (process.env.ADMIN_USERS_JSON) {
    try {
      const parsed = JSON.parse(process.env.ADMIN_USERS_JSON);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // Fail safely on corrupted JSON
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL || process.env.NOTIFICATION_EMAIL;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;

  if (adminEmail && passwordHash) {
    return [
      {
        id: 'admin-primary',
        name: process.env.ADMIN_NAME || 'Vedant Tiwari',
        email: adminEmail.trim().toLowerCase(),
        role: (process.env.ADMIN_ROLE as AdminRole) || 'Owner',
        title: 'Founder & Performance Director',
        status: 'Active',
        lastActive: 'Just now',
        passwordHash,
      },
    ];
  }

  return [];
}

export const DEFAULT_USERS: AdminUser[] = getAuthorizedUsers().map(({ passwordHash, ...user }) => user);

export function getAdminUserByEmail(email: string): AdminUser | undefined {
  if (!email) return undefined;
  const cleanEmail = email.trim().toLowerCase();
  const matched = getAuthorizedUsers().find(
    (u) => u.email.toLowerCase() === cleanEmail
  );
  if (!matched) return undefined;
  const { passwordHash: _, ...safeUser } = matched;
  return safeUser;
}

/**
 * Timing-safe string comparison
 */
export function constantTimeCompare(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Validate credentials against hashed passwords stored in environment variables.
 */
export async function validateAdminCredentials(
  email: string,
  password: string
): Promise<{ valid: boolean; user?: AdminUser; error?: string }> {
  if (!email || !password) {
    return { valid: false, error: 'Invalid credentials.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = getAuthorizedUsers();
  const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!matched || !matched.passwordHash) {
    return { valid: false, error: 'Invalid credentials.' };
  }

  const isMatch = await bcrypt.compare(password, matched.passwordHash);
  if (!isMatch) {
    return { valid: false, error: 'Invalid credentials.' };
  }

  const { passwordHash: _, ...safeUser } = matched;
  return { valid: true, user: safeUser };
}

/**
 * Generate HMAC-SHA256 signature using Web Crypto API.
 */
export async function generateHmac(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generate a signed session token. Short expiry by default (24h or browser session).
 */
export async function createSessionToken(user: AdminUser, durationHours = 24): Promise<string> {
  const secret = getSessionSecret();
  const expiresAt = Date.now() + durationHours * 60 * 60 * 1000;
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    expiresAt,
  };

  const payloadString = JSON.stringify(payload);
  const base64Payload = Buffer.from(payloadString, 'utf-8').toString('base64url');
  const signature = await generateHmac(base64Payload, secret);
  return `${base64Payload}.${signature}`;
}

/**
 * Verify session token validity, HMAC signature, and expiration using constant-time comparison.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<{ valid: boolean; user?: AdminUser }> {
  if (!token || typeof token !== 'string') {
    return { valid: false };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false };
  }

  const [base64Payload, providedSig] = parts;

  try {
    const secret = getSessionSecret();
    const expectedSig = await generateHmac(base64Payload, secret);

    if (!constantTimeCompare(providedSig, expectedSig)) {
      return { valid: false };
    }

    const jsonStr = Buffer.from(base64Payload, 'base64url').toString('utf-8');
    const data = JSON.parse(jsonStr);

    if (!data.expiresAt || Date.now() > data.expiresAt) {
      return { valid: false };
    }

    const user = getAdminUserByEmail(data.email);
    if (!user) {
      return { valid: false };
    }

    return { valid: true, user };
  } catch {
    return { valid: false };
  }
}

export function canPublish(role: AdminRole): boolean {
  return role === 'Owner' || role === 'Admin';
}

export function canEditCaseStudies(role: AdminRole): boolean {
  return role === 'Owner' || role === 'Admin' || role === 'Editor';
}

export function canEditBlogs(role: AdminRole): boolean {
  return role === 'Owner' || role === 'Admin' || role === 'Editor' || role === 'Blog Contributor';
}

export function canManageUsers(role: AdminRole): boolean {
  return role === 'Owner';
}

export function canManageSettings(role: AdminRole): boolean {
  return role === 'Owner' || role === 'Admin';
}
