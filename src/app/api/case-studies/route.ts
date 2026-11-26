import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getAllCaseStudies, getCaseStudyBySlug, ensureCaseStudiesDirectory } from '../../../lib/caseStudyStorage';
import { recordAuditLog } from '../../../lib/auditLog';
import { requireAdmin } from '../../../lib/requireAdmin';
import { redis } from '../../../lib/redis';

const caseStudiesDir = path.resolve(process.cwd(), 'src/data/case-studies');
const SLUG_REGEX = /^[a-z0-9-]+$/;

function validateAndResolveSlug(
  slug: unknown
): { valid: true; filePath: string; cleanSlug: string } | { valid: false; error: string } {
  if (!slug || typeof slug !== 'string') {
    return { valid: false, error: 'Slug coordinate is required.' };
  }

  const cleanSlug = slug.trim().toLowerCase();
  if (cleanSlug.length > 100 || !SLUG_REGEX.test(cleanSlug)) {
    return { valid: false, error: 'Invalid slug format.' };
  }

  const resolvedBase = path.resolve(caseStudiesDir);
  const targetPath = path.resolve(resolvedBase, `${cleanSlug}.json`);

  // Path Traversal Guard: ensure resolved targetPath is inside base directory
  if (!targetPath.startsWith(resolvedBase + path.sep) && targetPath !== resolvedBase) {
    return { valid: false, error: 'Invalid path resolution.' };
  }

  return { valid: true, filePath: targetPath, cleanSlug };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawSlug = searchParams.get('slug');

  try {
    if (rawSlug) {
      const slugValidation = validateAndResolveSlug(rawSlug);
      if (!slugValidation.valid) {
        return NextResponse.json({ error: slugValidation.error }, { status: 400 });
      }

      // 1. Check Redis cache first
      try {
        const cached = await redis.get(`vedantverse:casestudy:${slugValidation.cleanSlug}`);
        if (cached) {
          const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
          return NextResponse.json(parsed);
        }
      } catch {}

      // 2. Fallback to storage helper
      const study = getCaseStudyBySlug(slugValidation.cleanSlug);
      if (study) {
        return NextResponse.json(study);
      }
      return NextResponse.json({ error: 'Case study not found' }, { status: 404 });
    }

    const allStudies = getAllCaseStudies();
    return NextResponse.json(allStudies);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to retrieve case studies.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.authorized) return auth.response;

  try {
    ensureCaseStudiesDirectory();
    const body = await req.json();
    const { slug, name, status } = body;

    const slugValidation = validateAndResolveSlug(slug);
    if (!slugValidation.valid) {
      return NextResponse.json({ error: slugValidation.error }, { status: 400 });
    }

    body.slug = slugValidation.cleanSlug;
    body.updatedAt = new Date().toISOString();

    // 1. Sync to Upstash Redis for Vercel serverless persistence
    try {
      await redis.set(`vedantverse:casestudy:${body.slug}`, JSON.stringify(body));
    } catch (redisErr) {
      console.warn('Redis case study sync skipped:', redisErr);
    }

    // 2. Sync to local disk if filesystem is writable
    const isNew = !fs.existsSync(slugValidation.filePath);
    try {
      fs.writeFileSync(slugValidation.filePath, JSON.stringify(body, null, 2), 'utf8');
    } catch (writeErr) {
      console.warn('Filesystem write skipped (serverless environment):', writeErr);
    }

    // Record audit log
    recordAuditLog({
      action: isNew ? `Created case study: "${name || body.slug}"` : `Updated case study: "${name || body.slug}"`,
      category: status === 'PUBLISHED' ? 'publishing' : 'content',
      targetType: 'case-study',
      targetId: body.slug,
      targetTitle: name || body.slug,
      user: auth.user.name,
      userEmail: auth.user.email,
      userRole: auth.user.role,
      details: `Status set to ${status || 'PUBLISHED'}. Category: ${body.category || 'General'}.`,
    });

    return NextResponse.json({ message: 'Case study saved to catalog', study: body });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to save case study.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.authorized) return auth.response;

  const { searchParams } = new URL(req.url);
  const rawSlug = searchParams.get('slug');

  const slugValidation = validateAndResolveSlug(rawSlug);
  if (!slugValidation.valid) {
    return NextResponse.json({ error: slugValidation.error }, { status: 400 });
  }

  try {
    // 1. Delete from Redis
    try {
      await redis.del(`vedantverse:casestudy:${slugValidation.cleanSlug}`);
    } catch {}

    // 2. Delete from disk
    ensureCaseStudiesDirectory();
    if (fs.existsSync(slugValidation.filePath)) {
      const content = JSON.parse(fs.readFileSync(slugValidation.filePath, 'utf8'));
      fs.unlinkSync(slugValidation.filePath);

      recordAuditLog({
        action: `Deleted case study: "${content.name || slugValidation.cleanSlug}"`,
        category: 'content',
        targetType: 'case-study',
        targetId: slugValidation.cleanSlug,
        targetTitle: content.name || slugValidation.cleanSlug,
        user: auth.user.name,
        userEmail: auth.user.email,
        userRole: auth.user.role,
        details: `Case study removed from workspace catalog.`,
      });

      return NextResponse.json({ message: 'Case study file removed' });
    }

    return NextResponse.json({ error: 'Case study file not found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to remove case study.' }, { status: 500 });
  }
}
