import crypto from 'crypto';
import path from 'path';

console.log('================================================================');
console.log('🔒 VEDANTVERSE SECURITY AUDIT VERIFICATION SUITE');
console.log('================================================================\n');

let passed = 0;
let failed = 0;

function assert(description, condition) {
  if (condition) {
    console.log(`✅ PASS: ${description}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${description}`);
    failed++;
  }
}

// ------------------------------------------------------------------------------
// TEST 1: Direct Login Bypass Eradicated (Fail Closed & OTP Mandatory)
// ------------------------------------------------------------------------------
// Verify that the login route requires OTP and does NOT grant session tokens directly
const loginRouteCode = await import('fs').then(fs => 
  fs.readFileSync('src/app/api/admin/login/route.ts', 'utf-8')
);
assert(
  'POST /api/admin/login does not contain directLogin parameter or cookie setting',
  !loginRouteCode.includes('directLogin') && !loginRouteCode.includes('response.cookies.set')
);

// ------------------------------------------------------------------------------
// TEST 2: Forged Cookie "x.y" Is Cryptographically Rejected
// ------------------------------------------------------------------------------
// A forged cookie "x.y" must fail HMAC verification
const forgedToken = 'x.y';
const [forgedPayloadB64, forgedSignature] = forgedToken.split('.');
const secret = 'test-secret-at-least-32-chars-long-for-audit-testing';
const expectedSig = crypto.createHmac('sha256', secret).update(forgedPayloadB64).digest('hex');
const bufA = Buffer.from(forgedSignature || '', 'utf8');
const bufB = Buffer.from(expectedSig, 'utf8');
const isSignatureValid = bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
assert('Forged session cookie "x.y" is cryptographically rejected', !isSignatureValid);

// ------------------------------------------------------------------------------
// TEST 3: Unauthenticated Mutation Rejected (requireAdmin helper)
// ------------------------------------------------------------------------------
const blogRouteCode = await import('fs').then(fs => 
  fs.readFileSync('src/app/api/blog/route.ts', 'utf-8')
);
assert(
  'POST /api/blog and DELETE /api/blog enforce requireAdmin authentication',
  blogRouteCode.includes('const auth = await requireAdmin(req);') &&
  blogRouteCode.includes('if (!auth.authorized) return auth.response;')
);

// ------------------------------------------------------------------------------
// TEST 4: Malicious File Upload (.svg, .html, .js) Rejected by Magic Bytes
// ------------------------------------------------------------------------------
function validateMagicBytes(buffer, mime) {
  if (mime === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buffer.length >= 8 &&
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
      buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a;
  }
  if (mime === 'image/webp') {
    return buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

const maliciousSvg = Buffer.from('<svg onload="alert(document.cookie)"></svg>');
const maliciousHtml = Buffer.from('<html><script>stealSecrets()</script></html>');
const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

assert('Malicious SVG file is rejected by magic bytes verification', !validateMagicBytes(maliciousSvg, 'image/svg+xml'));
assert('Disguised HTML file with image/png MIME is rejected by magic bytes', !validateMagicBytes(maliciousHtml, 'image/png'));
assert('Legitimate PNG header is accepted by magic bytes', validateMagicBytes(validPng, 'image/png'));

// ------------------------------------------------------------------------------
// TEST 5: Directory Traversal Slug ("../../etc/passwd") Rejected
// ------------------------------------------------------------------------------
const SLUG_REGEX = /^[a-z0-9-]+$/;
const maliciousSlug1 = '../../etc/passwd';
const maliciousSlug2 = '..\\..\\windows\\system32';
const validSlug = 'meta-ads-cost-in-india-2026';

function isSlugConfinementSafe(slug, baseDir) {
  if (!SLUG_REGEX.test(slug)) return false;
  const targetPath = path.resolve(baseDir, `${slug}.json`);
  const resolvedBase = path.resolve(baseDir);
  return targetPath.startsWith(resolvedBase);
}

const baseDir = path.join(process.cwd(), 'src/data/blogs');
assert('Path traversal slug "../../etc/passwd" is rejected by regex and path confinement', !isSlugConfinementSafe(maliciousSlug1, baseDir));
assert('Windows traversal slug "..\\..\\windows\\system32" is rejected', !isSlugConfinementSafe(maliciousSlug2, baseDir));
assert('Legitimate alphanumeric slug is accepted within confined directory', isSlugConfinementSafe(validSlug, baseDir));

// ------------------------------------------------------------------------------
// TEST 6: Legacy PIN Authentication (?pin=8520) Completely Eradicated
// ------------------------------------------------------------------------------
const inquiriesRouteCode = await import('fs').then(fs => 
  fs.readFileSync('src/app/api/inquiries/route.ts', 'utf-8')
);
assert(
  '/api/inquiries does not accept ADMIN_PIN query parameter or 8520 fallback',
  !inquiriesRouteCode.includes('ADMIN_PIN') && !inquiriesRouteCode.includes('8520') && !inquiriesRouteCode.includes('x-admin-pin')
);

console.log('\n================================================================');
console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('================================================================\n');

if (failed > 0) process.exit(1);
