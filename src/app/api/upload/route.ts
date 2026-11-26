import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { requireAdmin } from '@/lib/requireAdmin';

// Allow up to 100 MB for high-resolution video creatives and reels
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

/**
 * Verify true file format by inspecting file signature magic bytes.
 * Strictly allows ONLY valid images (JPEG, PNG, WebP, GIF) and video creatives (MP4, WebM, MOV).
 * Strictly rejects SVG, HTML, JS, scripts, and executable types.
 */
function getValidatedMediaType(buffer: Buffer): { ext: string; mime: string; isVideo: boolean } | null {
  if (buffer.length < 8) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg', isVideo: false };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png', isVideo: false };
  }

  // WebP: RIFF (bytes 0-3) and WEBP (bytes 8-11)
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp', isVideo: false };
  }

  // GIF: GIF87a or GIF89a
  if (buffer.length >= 6 && buffer.subarray(0, 3).toString('ascii') === 'GIF') {
    return { ext: '.gif', mime: 'image/gif', isVideo: false };
  }

  // MP4 / M4V: ftyp box at byte 4
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { ext: '.mp4', mime: 'video/mp4', isVideo: true };
  }

  // WebM: EBML header 1A 45 DF A3 at byte 0
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { ext: '.webm', mime: 'video/webm', isVideo: true };
  }

  // QuickTime / MOV: moov or wide at byte 4
  if (
    buffer.length >= 8 &&
    (buffer.subarray(4, 8).toString('ascii') === 'moov' ||
      buffer.subarray(4, 8).toString('ascii') === 'wide')
  ) {
    return { ext: '.mov', mime: 'video/quicktime', isVideo: true };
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
      return NextResponse.json(
        { error: 'File exceeds maximum limit of 100 MB' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate real file type via magic bytes
    const mediaInfo = getValidatedMediaType(buffer);
    if (!mediaInfo) {
      return NextResponse.json(
        { error: 'Invalid file format. Allowed formats: JPEG, PNG, WebP, GIF, MP4, WebM, and MOV.' },
        { status: 400 }
      );
    }

    // Generate cryptographically random filename (ignore client-supplied name)
    const randomId = crypto.randomBytes(16).toString('hex');
    const filename = `${randomId}${mediaInfo.ext}`;

    // Cloud storage via Vercel Blob if configured
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const { put } = await import('@vercel/blob');
        const blob = await put(filename, buffer, {
          access: 'public',
          contentType: mediaInfo.mime,
        });

        return NextResponse.json({
          success: true,
          url: blob.url,
          filename,
          isVideo: mediaInfo.isVideo,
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
      isVideo: mediaInfo.isVideo,
    });
  } catch (error: any) {
    console.error('Upload processing error:', error);
    return NextResponse.json({ error: 'File upload processing failed.' }, { status: 500 });
  }
}
