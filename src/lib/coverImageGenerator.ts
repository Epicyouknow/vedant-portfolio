import fs from 'fs';
import path from 'path';

export interface CoverRowMetric {
  label: string;
  val: number; // 0..100 fill percentage
  text: string;
  color?: string;
}

export interface CoverGeneratorParams {
  title: string;
  slug: string;
  category?: string;
  tags?: string[];
  theme?: 'dark' | 'cream' | 'editorial';
  subtitle?: string;
  titleLine1?: string;
  titleLine2?: string;
  metricLabel?: string;
  metricValue?: string;
  metricSub?: string;
  rows?: CoverRowMetric[];
}

type Archetype =
  | 'cura'
  | 'travel-tech'
  | 'growth-framework'
  | 'logistics'
  | 'meta'
  | 'google'
  | 'tracking'
  | 'compliance'
  | 'app'
  | 'realestate'
  | 'search-ai'
  | 'seasonal'
  | 'general';

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = w;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function cleanMiniLabel(label: string): string {
  const noParens = label.replace(/\s*\([^)]*\)/g, '').trim();
  if (noParens.length <= 24) return noParens;
  const words = noParens.split(/\s+/);
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > 24 && out) break;
    out = next;
  }
  return out || noParens.slice(0, 24);
}

function detectArchetype(text: string): Archetype {
  const lower = text.toLowerCase();

  if (lower.includes('cura') || lower.includes('scaled-cura')) return 'cura';
  if (lower.includes('travel-tech') || lower.includes('ai itinerary')) return 'travel-tech';
  if (
    lower.includes('scale-leads') ||
    lower.includes('slash cost per result') ||
    lower.includes('diagnostic scaling') ||
    lower.includes('3x lead')
  ) {
    return 'growth-framework';
  }
  if (
    lower.includes('suspension') ||
    lower.includes('compliance') ||
    lower.includes('verification disruption')
  ) {
    return 'compliance';
  }
  if (
    lower.includes('app user acquisition') ||
    lower.includes('cpi') ||
    lower.includes('uac') ||
    lower.includes('jiohotstar')
  ) {
    return 'app';
  }
  if (lower.includes('real estate') || lower.includes('site-visit') || lower.includes('property')) {
    return 'realestate';
  }
  if (
    lower.includes('search ads in 2026') ||
    lower.includes('intent > keywords') ||
    lower.includes('ai search') ||
    lower.includes('vector')
  ) {
    return 'search-ai';
  }
  if (lower.includes('seasonal') || lower.includes('festive') || lower.includes('emotional festive')) {
    return 'seasonal';
  }
  if (
    lower.includes('tracking') ||
    lower.includes('ga4') ||
    lower.includes('gtm') ||
    lower.includes('shopify') ||
    lower.includes('pixel') ||
    lower.includes('capi')
  ) {
    return 'tracking';
  }
  if (
    lower.includes('logistic') ||
    lower.includes('freight') ||
    lower.includes('courier') ||
    lower.includes('supply') ||
    lower.includes('transport') ||
    lower.includes('b2b freight')
  ) {
    return 'logistics';
  }
  if (lower.includes('meta') || lower.includes('advantage') || lower.includes('creative testing') || lower.includes('attribution')) {
    return 'meta';
  }
  if (lower.includes('google') || lower.includes('pmax') || lower.includes('performance max') || lower.includes('search ads')) {
    return 'google';
  }
  return 'general';
}

interface ArchetypeTelemetry {
  metricLabel: string;
  metricValue: string;
  metricSub: string;
  rows: CoverRowMetric[];
}

function getArchetypeTelemetry(archetype: Archetype): ArchetypeTelemetry {
  switch (archetype) {
    case 'cura':
      return {
        metricLabel: 'VERIFIED CPR DROP',
        metricValue: '₹278 → ₹149',
        metricSub: '11.0 Results/Day · ₹13.4L Checkout Value',
        rows: [
          { label: 'BLR & HYD Tech Pros', val: 92, text: '₹133.92 CPR (71)', color: '#10B981' },
          { label: 'Engineer Founder Reel', val: 88, text: '₹108.77 Top CPR', color: '#ED463B' },
          { label: 'Daily Conversion Pace', val: 86, text: '+185% Lift (11/d)', color: '#3B82F6' },
        ],
      };
    case 'travel-tech':
      return {
        metricLabel: 'APP FUNNEL CPR',
        metricValue: '₹125',
        metricSub: '3.65% Peak CTR · 84.2% 3-Sec Hook VTR',
        rows: [
          { label: 'Contrast Hook VTR', val: 90, text: '84.2% 3-Sec VTR', color: '#ED463B' },
          { label: 'App Store Funnel CPR', val: 86, text: '₹125 CPR', color: '#10B981' },
          { label: 'BLR-HYD Early Adopters', val: 78, text: '61.2% Share', color: '#3B82F6' },
        ],
      };
    case 'growth-framework':
      return {
        metricLabel: 'COST / RESULT DROP',
        metricValue: '↓46%',
        metricSub: '+185% Lead Velocity · 80/20 Scaling Rule',
        rows: [
          { label: 'Verified Lead Velocity', val: 92, text: '+185% Surge', color: '#10B981' },
          { label: 'Cost Per Result Cut', val: 86, text: '-46% Dropped', color: '#ED463B' },
          { label: '48h Bleeder Pruning', val: 78, text: '>2.5x Median Cut', color: '#F59E0B' },
        ],
      };
    case 'logistics':
      return {
        metricLabel: 'VERIFIED AVG CPL',
        metricValue: '₹248',
        metricSub: '-38% Wasted Spend · 42.8% SQL Gateway',
        rows: [
          { label: 'SQL Qualification Rate', val: 84, text: '42.8% Verified', color: '#ED463B' },
          { label: 'Commercial CPL Drop', val: 88, text: '-38% Ad Spend', color: '#10B981' },
          { label: 'Tier-1 Freight Hubs', val: 76, text: '14 Active Cities', color: '#3B82F6' },
        ],
      };
    case 'tracking':
      return {
        metricLabel: 'EVENT MATCH QUALITY',
        metricValue: '9.8 / 10',
        metricSub: '100% Deduplication · 1st-Party sGTM Proxy',
        rows: [
          { label: 'DataLayer Match Quality', val: 96, text: '9.8 / 10 EMQ', color: '#10B981' },
          { label: 'Server Deduplication', val: 100, text: '100% Verified', color: '#ED463B' },
          { label: 'GTM Web Client Stream', val: 90, text: '0ms Signal Drops', color: '#3B82F6' },
        ],
      };
    case 'compliance':
      return {
        metricLabel: 'POLICY HEALTH SCORE',
        metricValue: '100%',
        metricSub: '<12 Hours Appeal SLA · 0 Billing Flags',
        rows: [
          { label: 'DUNS Identity Match', val: 100, text: '100% Passed', color: '#10B981' },
          { label: 'Business Ops Audit', val: 92, text: 'Verified Safe', color: '#3B82F6' },
          { label: 'Appeals Recovery SLA', val: 86, text: '<12 Hours', color: '#ED463B' },
        ],
      };
    case 'app':
      return {
        metricLabel: 'GOOGLE UAC CPI',
        metricValue: '₹18.40',
        metricSub: '84.2% Video VTR · 99.2% SKAN 4.0 Signal',
        rows: [
          { label: 'JioHotstar OTT Video', val: 84, text: '84.2% VTR', color: '#ED463B' },
          { label: 'Day-7 IAP Lift', val: 88, text: '+34.8% Baseline', color: '#10B981' },
          { label: 'First-Purchase CAC', val: 78, text: '₹142 Target', color: '#3B82F6' },
        ],
      };
    case 'realestate':
      return {
        metricLabel: 'SITE-VISIT CPL',
        metricValue: '₹1,850',
        metricSub: '-46% vs Portals · Top 5% HNW Pincodes',
        rows: [
          { label: 'Two-Step OTP Quality', val: 96, text: '96.2% Genuine', color: '#10B981' },
          { label: 'Site Experience Show-Up', val: 82, text: '78.4% Verified', color: '#ED463B' },
          { label: 'Portal Cost Reduction', val: 88, text: '-46% CPL Drop', color: '#3B82F6' },
        ],
      };
    case 'search-ai':
      return {
        metricLabel: 'SEMANTIC PRECISION',
        metricValue: '97.4%',
        metricSub: '42.6% Query Waste Blocked · 3.8x ROAS',
        rows: [
          { label: 'Broad Intent Precision', val: 95, text: '97.4% Relevant', color: '#10B981' },
          { label: 'Wasted Query Savings', val: 84, text: '42.6% Saved', color: '#ED463B' },
          { label: 'Vector Embedding Match', val: 90, text: '>0.92 Cosine', color: '#3B82F6' },
        ],
      };
    case 'seasonal':
      return {
        metricLabel: 'PEAK CONVERSION LIFT',
        metricValue: '3.5x',
        metricSub: '5.8x Urgency ROAS · 99.4% On-Time SLA',
        rows: [
          { label: 'Phase 2 Cutoff Urgency', val: 92, text: '5.80x ROAS', color: '#ED463B' },
          { label: 'Phase 1 Emotional NRI', val: 80, text: '4.60x ROAS', color: '#F59E0B' },
          { label: '4-Day Express Dispatch', val: 96, text: '99.4% On-Time', color: '#10B981' },
        ],
      };
    case 'meta':
      return {
        metricLabel: 'WINNER CONCEPT ROAS',
        metricValue: '7.94x',
        metricSub: 'Founder Story Hook · 9.4 / 10 CAPI EMQ',
        rows: [
          { label: 'Founder Story Concept', val: 92, text: '7.94x ROAS', color: '#ED463B' },
          { label: 'Pain-Point Hook', val: 74, text: '4.82x ROAS', color: '#F59E0B' },
          { label: 'CAPI Deduplication', val: 96, text: '99.8% Verified', color: '#10B981' },
        ],
      };
    case 'google':
      return {
        metricLabel: 'TARGET ROAS TIER',
        metricValue: '620%',
        metricSub: 'Brand Exclusions + High-LTV Geo +25%',
        rows: [
          { label: 'High-Margin Hero Assets', val: 92, text: '620% tROAS', color: '#10B981' },
          { label: 'High-LTV Geo Lift Rule', val: 78, text: '+25% Multiplier', color: '#3B82F6' },
          { label: 'Brand Exclusion Filter', val: 88, text: 'Zero Overlap', color: '#ED463B' },
        ],
      };
    default:
      return {
        metricLabel: 'VERIFIED D2C ROAS',
        metricValue: '4.60x',
        metricSub: '₹50L+ Audited Spend · Empirically Tested',
        rows: [
          { label: 'Peak Campaign ROAS', val: 90, text: '4.60x Blended', color: '#ED463B' },
          { label: 'Audited Ad Spend Pool', val: 84, text: '₹50L+ Managed', color: '#10B981' },
          { label: 'Conversion Lift Velocity', val: 78, text: 'Multi-Channel', color: '#3B82F6' },
        ],
      };
  }
}

/**
 * Generates an ultra-clean, collision-free 16:9 (1200x675) SVG editorial cover image.
 */
export function generateCoverSvg(params: CoverGeneratorParams): string {
  const {
    title,
    category = 'Performance Marketing',
    theme = 'dark',
    tags = [],
    slug = '',
    subtitle,
    titleLine1,
    titleLine2,
    metricLabel,
    metricValue,
    metricSub,
    rows,
  } = params;

  const isCream = theme === 'cream';
  const archetype = detectArchetype(`${slug} ${title} ${category} ${tags.join(' ')}`);
  const telemetry = getArchetypeTelemetry(archetype);

  const finalMetricLabel = metricLabel || telemetry.metricLabel;
  const finalMetricValue = metricValue || telemetry.metricValue;
  const finalMetricSub = metricSub || telemetry.metricSub;
  const finalRows = (rows && rows.length > 0 ? rows : telemetry.rows).slice(0, 3);

  // Left-column title wrapping: guarantee <= 565px width so zero overlap with right panel (x=695)
  let tLines: string[] = [];
  if (titleLine1) {
    tLines = titleLine2 ? [titleLine1, titleLine2] : [titleLine1];
  } else {
    const cleanTitle = title.trim();
    const wrapped26 = wrapText(cleanTitle, 26);
    if (wrapped26.length <= 2) {
      tLines = wrapped26;
    } else {
      const wrapped32 = wrapText(cleanTitle, 32);
      tLines = wrapped32.slice(0, 3);
      if (wrapped32.length > 3) {
        tLines[2] = cleanMiniLabel(tLines[2]);
      }
    }
  }

  const maxLineLen = Math.max(...tLines.map((l) => l.length), 1);
  const titleFontSize = tLines.length >= 3 ? (maxLineLen > 28 ? 27 : 29) : maxLineLen > 28 ? 31 : 34;
  const titleLineGap = tLines.length >= 3 ? 40 : 46;
  const subtitleY = 82 + tLines.length * titleLineGap + 18;

  const defaultSubtitle =
    subtitle ||
    'Empirical media buying systems, benchmark telemetry, and sustainable scale architecture.';
  let subLines = wrapText(defaultSubtitle, 58);
  if (subLines.length > 2) {
    subLines = wrapText(defaultSubtitle, 64).slice(0, 2);
  }

  const categoryUpper = category.trim().toUpperCase();
  const eyebrowText = `VEDANTVERSE • ${categoryUpper}`;
  const categoryPillWidth = Math.min(545, Math.max(220, Math.ceil(eyebrowText.length * 8.6 + 52)));

  const valLen = finalMetricValue.length;
  const metricValFontSize = valLen <= 7 ? 46 : valLen <= 10 ? 36 : 28;
  const metricSubFontSize = finalMetricSub.length > 38 ? 10.5 : finalMetricSub.length > 32 ? 11.5 : 12;

  const cleanSlug = slug.replace(/^\/+|\/+$/g, '') || 'insights';
  const fullUrl = `vedantverse.in/blog/${cleanSlug}`;
  const urlFontSize = fullUrl.length > 62 ? 11 : 13;
  const pillWidth = Math.min(
    555,
    Math.max(320, Math.ceil(fullUrl.length * (urlFontSize === 11 ? 6.9 : 8.1) + 42))
  );

  const safeBgStop1 = isCream ? '#F5F2EC' : '#141413';
  const safeBgStop2 = isCream ? '#EAE4D8' : '#0B0B0A';
  const cardBg = isCream ? '#FFFFFF' : '#161615';
  const cardBorder = isCream ? '#E2DDD2' : '#2B2A27';
  const rightCardBg = isCream ? '#FAF8F4' : '#111110';
  const rightHeaderBg = isCream ? '#EFEAE0' : '#1D1C1A';
  const boxBg = isCream ? '#FFFFFF' : '#171716';
  const pillBg = isCream ? '#F2EEE6' : '#1F1D1B';
  const urlPillBg = isCream ? '#EFEBE2' : '#10100F';
  const textPrimary = isCream ? '#191919' : '#FFFFFF';
  const textSecondary = isCream ? '#57534E' : '#9E9B93';
  const textMuted = isCream ? '#78716C' : '#8C887F';
  const dividerColor = isCream ? '#E5E0D6' : '#2A2927';
  const barTrackColor = isCream ? '#E7E2D8' : '#232220';
  const gridStroke = isCream ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';

  const miniBarsSvg = finalRows
    .map((r, i) => {
      const yOff = i * 52;
      const barW = Math.max(36, Math.round((Math.min(100, Math.max(8, r.val)) / 100) * 356));
      const shortLbl = cleanMiniLabel(r.label);
      const color = r.color || (i === 0 ? '#ED463B' : i === 1 ? '#10B981' : '#3B82F6');
      return `
        <g transform="translate(0, ${yOff})">
          <text x="0" y="0" fill="${isCream ? '#57534E' : '#A9A69F'}" font-family="sans-serif" font-size="11" font-weight="600">${escapeXml(shortLbl)}</text>
          <text x="356" y="0" fill="${color}" font-family="monospace" font-size="10.8" font-weight="700" text-anchor="end">${escapeXml(r.text)}</text>
          <rect x="0" y="10" width="356" height="8" rx="4" fill="${barTrackColor}" />
          <rect x="0" y="10" width="${barW}" height="8" rx="4" fill="${color}" />
        </g>`;
    })
    .join('\n');

  const safeId = cleanSlug.replace(/[^a-zA-Z0-9_-]/g, '') || 'cover';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  <defs>
    <linearGradient id="bg-${safeId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${safeBgStop1}" />
      <stop offset="100%" stop-color="${safeBgStop2}" />
    </linearGradient>
    <pattern id="grid-${safeId}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${gridStroke}" stroke-width="1" />
    </pattern>
  </defs>

  <rect width="1200" height="675" fill="url(#bg-${safeId})" />
  <rect width="1200" height="675" fill="url(#grid-${safeId})" />
  <circle cx="1100" cy="80" r="300" fill="#ED463B" opacity="0.07" />
  <rect x="44" y="44" width="1112" height="587" rx="28" fill="${cardBg}" stroke="${cardBorder}" stroke-width="1.5" />

  <!-- LEFT COLUMN (strictly confined x=86..655, zero right-panel overlap) -->
  <g transform="translate(86, 86)">
    <!-- Category Eyebrow Pill -->
    <rect x="0" y="0" width="${categoryPillWidth}" height="30" rx="15" fill="${pillBg}" stroke="#ED463B" stroke-width="1.2" />
    <circle cx="16" cy="15" r="4" fill="#ED463B" />
    <text x="30" y="19" fill="#ED463B" font-family="monospace" font-size="11.5" font-weight="800" letter-spacing="1.4">${escapeXml(eyebrowText)}</text>

    <!-- Editorial Title -->
    ${tLines
      .map((line, idx) => {
        const yPos = 98 + idx * titleLineGap;
        const fill = idx === tLines.length - 1 && tLines.length > 1 ? '#ED463B' : textPrimary;
        return `<text x="0" y="${yPos}" fill="${fill}" font-family="sans-serif" font-size="${titleFontSize}" font-weight="800" letter-spacing="-0.5">${escapeXml(line)}</text>`;
      })
      .join('\n    ')}

    <!-- Concise 2-Line Summary -->
    <g transform="translate(0, ${Math.max(198, subtitleY)})">
      ${subLines
        .map(
          (line, idx) =>
            `<text x="0" y="${idx * 24}" fill="${textSecondary}" font-family="sans-serif" font-size="15" font-weight="500">${escapeXml(line)}</text>`
        )
        .join('\n      ')}
    </g>

    <!-- Author Divider & Byline -->
    <g transform="translate(0, 315)">
      <line x1="0" y1="0" x2="545" y2="0" stroke="${dividerColor}" stroke-width="1" />
      <circle cx="20" cy="36" r="18" fill="${dividerColor}" />
      <text x="20" y="41" fill="${isCream ? '#191919' : '#F5F2EC'}" font-family="sans-serif" font-size="13" font-weight="800" text-anchor="middle">VT</text>
      <text x="50" y="32" fill="${isCream ? '#191919' : '#F5F2EC'}" font-family="sans-serif" font-size="14" font-weight="700">Vedant Tiwari</text>
      <text x="50" y="49" fill="${textMuted}" font-family="sans-serif" font-size="12" font-weight="500">Senior Performance Marketing Executive · Mumbai</text>
    </g>

    <!-- Full-Width Fitting URL Slug Pill -->
    <g transform="translate(0, 412)">
      <rect x="0" y="0" width="${pillWidth}" height="44" rx="12" fill="${urlPillBg}" stroke="${cardBorder}" stroke-width="1.2" />
      <text x="18" y="27" fill="${isCream ? '#292524' : '#E6E2D8'}" font-family="monospace" font-size="${urlFontSize}" font-weight="700">${escapeXml(fullUrl)}</text>
    </g>
  </g>

  <!-- RIGHT COLUMN METRIC PANEL (x=695..1115, width=420, height=490) -->
  <g transform="translate(695, 92)">
    <rect x="0" y="0" width="420" height="490" rx="22" fill="${rightCardBg}" stroke="${cardBorder}" stroke-width="1.5" />
    <rect x="0" y="0" width="420" height="46" rx="22" fill="${rightHeaderBg}" />
    <rect x="0" y="24" width="420" height="22" fill="${rightHeaderBg}" />
    <circle cx="26" cy="23" r="5" fill="#ED463B" />
    <circle cx="42" cy="23" r="5" fill="#EAB308" />
    <circle cx="58" cy="23" r="5" fill="#10B981" />
    <text x="78" y="27" fill="${textMuted}" font-family="monospace" font-size="11" font-weight="700" letter-spacing="1.2">CAMPAIGN TELEMETRY</text>

    <!-- Top Highlight Metric Box -->
    <g transform="translate(26, 70)">
      <rect x="0" y="0" width="368" height="156" rx="16" fill="${boxBg}" stroke="#ED463B" stroke-width="1.4" />
      <text x="22" y="34" fill="${isCream ? '#57534E' : '#A9A69F'}" font-family="monospace" font-size="11.5" font-weight="700" letter-spacing="1.3">${escapeXml(finalMetricLabel)}</text>
      <text x="22" y="96" fill="${textPrimary}" font-family="sans-serif" font-size="${metricValFontSize}" font-weight="900" letter-spacing="-0.8">${escapeXml(finalMetricValue)}</text>
      <text x="22" y="132" fill="#10B981" font-family="monospace" font-size="${metricSubFontSize}" font-weight="700">${escapeXml(finalMetricSub)}</text>
    </g>

    <!-- 3 Empirical Benchmark Bars -->
    <g transform="translate(32, 266)">
      ${miniBarsSvg}
    </g>

    <line x1="26" y1="436" x2="394" y2="436" stroke="${dividerColor}" stroke-width="1" />
    <text x="28" y="464" fill="${textMuted}" font-family="monospace" font-size="11" font-weight="600">2026 EMPIRICAL BENCHMARK • VEDANTVERSE</text>
  </g>
</svg>`;
}

/**
 * Saves generated cover image directly to /public/covers/{slug}.svg and returns URL path.
 */
export async function saveCoverImage(params: CoverGeneratorParams): Promise<string> {
  const { slug } = params;
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const svgContent = generateCoverSvg({ ...params, slug: cleanSlug });

  try {
    const coversDir = path.join(process.cwd(), 'public/covers');
    if (!fs.existsSync(coversDir)) {
      fs.mkdirSync(coversDir, { recursive: true });
    }
    const filePath = path.join(coversDir, `${cleanSlug}.svg`);
    fs.writeFileSync(filePath, svgContent, 'utf8');
    return `/covers/${cleanSlug}.svg`;
  } catch (err) {
    console.warn(`Could not save cover image to disk for ${cleanSlug}, returning data URI:`, err);
    const base64 = Buffer.from(svgContent).toString('base64');
    return `data:image/svg+xml;base64,${base64}`;
  }
}
