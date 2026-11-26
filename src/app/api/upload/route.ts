import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { requireAdmin } from '@/lib/requireAdmin';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Verify true file format by inspecting file signature magic bytes.
 * Strictly allows ONLY JPEG, PNG, and WebP.
 * Strictly rejects SVG, HTML, JS, scripts, and executables.
 */
function getValidatedImageType(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }

  // WebP: RIFF (bytes 0-3) and WEBP (bytes 8-11)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }

  return null;
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.authorized) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File exceeds maximum limit of 5 MB' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate real file type via magic bytes
    const imageInfo = getValidatedImageType(buffer);
    if (!imageInfo) {
      return NextResponse.json(
        { error: 'Invalid file format. Only JPEG, PNG, and WebP images are allowed.' },
        { status: 400 }
      );
    }

    // Generate cryptographically random filename (ignore client-supplied name)
    const randomId = crypto.randomBytes(16).toString('hex');
    const filename = `${randomId}${imageInfo.ext}`;

    // Cloud storage via Vercel Blob if configured
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const { put } = await import('@vercel/blob');
        const blob = await put(filename, buffer, {
          access: 'public',
          contentType: imageInfo.mime,
        });

        return NextResponse.json({
          success: true,
          url: blob.url,
          filename,
        });
      } catch (blobErr) {
        console.error('Vercel Blob upload error, falling back to local storage:', blobErr);
      }
    }

    // Local filesystem storage (for development and persistent volumes)
    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filePath = path.resolve(uploadsDir, filename);
    if (!filePath.startsWith(uploadsDir)) {
      return NextResponse.json({ error: 'Invalid destination' }, { status: 400 });
    }

    await fs.promises.writeFile(filePath, buffer);

    const publicUrl = `/uploads/${filename}`;
    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
    });
  } catch (error: any) {
    console.error('Upload processing error:', error);
    return NextResponse.json({ error: 'File upload processing failed.' }, { status: 500 });
  }
}
