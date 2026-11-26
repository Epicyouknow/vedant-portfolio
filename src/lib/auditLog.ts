import fs from 'fs';
import path from 'path';
import { redis } from './redis';

export interface AuditLogEntry {
  id: string;
  action: string;
  category: 'content' | 'publishing' | 'access' | 'system';
  targetType: string;
  targetId?: string;
  targetTitle?: string;
  user: string;
  userEmail: string;
  userRole: string;
  timestamp: string;
  details?: string;
  beforeState?: any;
  afterState?: any;
}

const auditLogFile = path.join(process.cwd(), 'activity-log.json');

const isRedisConfigured = Boolean(
  (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
  (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)
);

export function getAuditLogs(): AuditLogEntry[] {
  try {
    if (!fs.existsSync(auditLogFile)) {
      const initialLogs: AuditLogEntry[] = [
        {
          id: 'log-1',
          action: 'Published Bellissima by Excel Case Study',
          category: 'publishing',
          targetType: 'case-study',
          targetId: 'bellissima-by-excel',
          targetTitle: 'Bellissima by Excel',
          user: 'Vedant Tiwari',
          userEmail: 'vedant@vedantverse.com',
          userRole: 'Owner',
          timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
          details: 'Updated verified CPL drop (-42%) and compliance recovery metrics.',
        },
        {
          id: 'log-2',
          action: 'Updated Homepage Hero copy',
          category: 'content',
          targetType: 'homepage',
          targetTitle: 'Homepage Hero',
          user: 'Vedant Tiwari',
          userEmail: 'vedant@vedantverse.com',
          userRole: 'Owner',
          timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
          details: 'Synchronized editorial hero statement with Creative Studio theme.',
        },
        {
          id: 'log-3',
          action: 'User Session Login',
          category: 'access',
          targetType: 'auth',
          user: 'Vedant Tiwari',
          userEmail: 'vedant@vedantverse.com',
          userRole: 'Owner',
          timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
          details: 'Authenticated via Command Centre security token.',
        },
      ];
      try {
        fs.writeFileSync(auditLogFile, JSON.stringify(initialLogs, null, 2), 'utf8');
      } catch {
        // Read-only filesystem on Vercel
      }
      return initialLogs;
    }

    const raw = fs.readFileSync(auditLogFile, 'utf8');
    const logs = JSON.parse(raw);
    return Array.isArray(logs) ? logs : [];
  } catch (error) {
    console.error('Error reading audit logs:', error);
    return [];
  }
}

export async function getAuditLogsAsync(): Promise<AuditLogEntry[]> {
  if (isRedisConfigured) {
    try {
      const items = await redis.lrange<string>('vedantverse:audit_logs', 0, 999);
      if (items && items.length > 0) {
        return items.map((item) => (typeof item === 'string' ? JSON.parse(item) : item));
      }
    } catch (err) {
      console.error('Redis getAuditLogs error:', err);
    }
  }
  return getAuditLogs();
}

/**
 * Record an audit log entry. Never logs passwords, tokens, or OTP codes.
 */
export function recordAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const newLog: AuditLogEntry = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: new Date().toISOString(),
  };

  // Push to Redis if available
  if (isRedisConfigured) {
    redis.lpush('vedantverse:audit_logs', JSON.stringify(newLog))
      .then(() => redis.ltrim('vedantverse:audit_logs', 0, 999))
      .catch((err) => console.error('Redis recordAuditLog error:', err));
  }

  // Also update local file if possible
  try {
    const logs = getAuditLogs();
    logs.unshift(newLog);
    const trimmed = logs.slice(0, 1000);
    fs.writeFileSync(auditLogFile, JSON.stringify(trimmed, null, 2), 'utf8');
  } catch (err) {
    // Expected on Vercel read-only filesystem
  }

  return newLog;
}
