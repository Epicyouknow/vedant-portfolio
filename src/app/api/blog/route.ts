import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import fs from 'fs';
import path from 'path';
import { recordAuditLog } from '../../../lib/auditLog';
import { requireAdmin } from '../../../lib/requireAdmin';
import { redis } from '../../../lib/redis';

const blogsDirectory = path.resolve(process.cwd(), 'src/data/blogs');
const SLUG_REGEX = /^[a-z0-9-]+$/;

function ensureBlogsDirectory() {
  try {
    if (!fs.existsSync(blogsDirectory)) {
      fs.mkdirSync(blogsDirectory, { recursive: true });
    }
  } catch {
    // Read-only filesystem on serverless environments
  }
}

/**
 * Validates slug format and strictly verifies the resolved path stays inside blogsDirectory.
 */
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

  const resolvedBase = path.resolve(blogsDirectory);
  const targetPath = path.resolve(resolvedBase, `${cleanSlug}.json`);

  // Path Traversal Guard: confirm targetPath begins with resolved base directory
  if (!targetPath.startsWith(resolvedBase + path.sep) && targetPath !== resolvedBase) {
    return { valid: false, error: 'Invalid path resolution.' };
  }

  return { valid: true, filePath: targetPath, cleanSlug };
}

// GET handler: retrieve lists or individual JSON contents
export async function GET(req: NextRequest) {
  ensureBlogsDirectory();
  const { searchParams } = new URL(req.url);
  const rawSlug = searchParams.get('slug');

  try {
    if (rawSlug) {
      const slugValidation = validateAndResolveSlug(rawSlug);
      if (!slugValidation.valid) {
        return NextResponse.json({ error: slugValidation.error }, { status: 400 });
      }

      // Check cloud Redis storage first
      try {
        const cached = await redis.get(`vedantverse:blog:${slugValidation.cleanSlug}`);
        if (cached) {
          const parsed = typeof cached === 'string' ? JSON.parse(cached) : cached;
          return NextResponse.json(parsed);
        }
      } catch {
        // Fallback to disk
      }

      // Read from disk
      if (fs.existsSync(slugValidation.filePath)) {
        const fileContents = fs.readFileSync(slugValidation.filePath, 'utf8');
        return NextResponse.json(JSON.parse(fileContents));
      }

      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // List all summaries
    const summariesMap = new Map<string, any>();

    // 1. Read from disk catalog
    if (fs.existsSync(blogsDirectory)) {
      const fileNames = fs.readdirSync(blogsDirectory);
      fileNames
        .filter((fileName) => fileName.endsWith('.json'))
        .forEach((fileName) => {
          try {
            const filePath = path.join(blogsDirectory, fileName);
            const fileContents = fs.readFileSync(filePath, 'utf8');
            const parsed = JSON.parse(fileContents);
            if (parsed.slug) {
              summariesMap.set(parsed.slug, {
                title: parsed.title,
                slug: parsed.slug,
                category: parsed.category,
                status: parsed.status || 'Published',
                publishDate: parsed.publishDate,
                featured: parsed.featured || false,
                views: parsed.views || 0,
                coverImage: parsed.coverImage,
                summary: parsed.summary,
                tags: parsed.tags || [],
                author: parsed.author,
                seoMeta: parsed.seoMeta,
              });
            }
          } catch {}
        });
    }

    const summaries = Array.from(summariesMap.values());
    summaries.sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
    return NextResponse.json(summaries);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to retrieve articles.' }, { status: 500 });
  }
}

// POST handler: write strategy files with strict sanitization and Redis sync
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.authorized) return auth.response;

  ensureBlogsDirectory();

  try {
    const body = await req.json();
    const { slug, title, status } = body;

    const slugValidation = validateAndResolveSlug(slug);
    if (!slugValidation.valid) {
      return NextResponse.json({ error: slugValidation.error }, { status: 400 });
    }

    body.slug = slugValidation.cleanSlug;
    if (!body.status) {
      body.status = 'Published';
    }

    // 1. Persist to Upstash Redis for serverless persistence on Vercel
    try {
      await redis.set(`vedantverse:blog:${body.slug}`, JSON.stringify(body));
    } catch (redisErr) {
      console.warn('Redis blog sync skipped:', redisErr);
    }

    // 2. Persist to local disk when filesystem is writeable
    const isNew = !fs.existsSync(slugValidation.filePath);
    try {
      fs.writeFileSync(slugValidation.filePath, JSON.stringify(body, null, 2), 'utf8');
    } catch (writeErr) {
      console.warn('Filesystem write skipped (serverless read-only environment):', writeErr);
    }

    // Record audit log
    recordAuditLog({
      action: isNew ? `Created blog post: "${title || body.slug}"` : `Updated blog post: "${title || body.slug}"`,
      category: body.status === 'Published' ? 'publishing' : 'content',
      targetType: 'blog',
      targetId: body.slug,
      targetTitle: title || body.slug,
      user: auth.user.name,
      userEmail: auth.user.email,
      userRole: auth.user.role,
      details: `Status set to ${body.status}. Category: ${body.category || 'General'}.`,
    });

    try {
      revalidatePath('/blog');
      revalidatePath('/blog/' + body.slug);
      revalidatePath('/');
      revalidatePath('/sitemap.xml');
    } catch {}

    return NextResponse.json({ message: 'Article written to catalog', article: body });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to save article.' }, { status: 500 });
  }
}

// DELETE handler: remove strategy files with strict path confinement
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.authorized) return auth.response;

  ensureBlogsDirectory();
  const { searchParams } = new URL(req.url);
  const rawSlug = searchParams.get('slug');

  const slugValidation = validateAndResolveSlug(rawSlug);
  if (!slugValidation.valid) {
    return NextResponse.json({ error: slugValidation.error }, { status: 400 });
  }

  try {
    // 1. Delete from Upstash Redis
    try {
      await redis.del(`vedantverse:blog:${slugValidation.cleanSlug}`);
    } catch {}

    // 2. Delete from disk if present
    if (fs.existsSync(slugValidation.filePath)) {
      const content = JSON.parse(fs.readFileSync(slugValidation.filePath, 'utf8'));
      fs.unlinkSync(slugValidation.filePath);

      recordAuditLog({
        action: `Deleted blog post: "${content.title || slugValidation.cleanSlug}"`,
        category: 'content',
        targetType: 'blog',
        targetId: slugValidation.cleanSlug,
        targetTitle: content.title || slugValidation.cleanSlug,
        user: auth.user.name,
        userEmail: auth.user.email,
        userRole: auth.user.role,
        details: `Article permanently removed from catalog.`,
      });

      try {
        revalidatePath('/blog');
        revalidatePath('/blog/' + slugValidation.cleanSlug);
        revalidatePath('/');
        revalidatePath('/sitemap.xml');
      } catch {}

      return NextResponse.json({ message: 'Article removed from catalog' });
    }

    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete article.' }, { status: 500 });
  }
}
