export interface ExtractedActionLink {
  url: string;
  label: string;
}

export interface EmailHealthSummary {
  spamScore: number | null;
  spamStatus: 'clean' | 'warning' | 'danger' | 'unknown';
  sizeBytes: number | null;
  gmailClipped: boolean;
  hasHtml: boolean;
  hasPlainText: boolean;
}

const OTP_KEYWORD_PATTERN =
  /(?:verification|verify|confirm(?:ation)?|security|one[- ]time|otp|2fa|passcode|pin|code|token|best[aä]tigungscode|sicherheitscode|verifizierungscode|einmalcode)[^0-9A-Za-z]{0,24}([0-9]{4,8})\b/gi;

const STANDALONE_OTP_PATTERN = /(?:^|[\s:>])([0-9]{6})(?:$|[\s<.,!])/gm;

const ACTION_URL_KEYWORDS =
  /(verify|confirm|activate|activation|reset|magic|token=|auth|accept|invite|onboarding|bestaetig|bestatig|aktivier)/i;

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyYearOrNoise(code: string): boolean {
  if (code.length === 4) {
    const num = Number(code);
    if (num >= 1900 && num <= 2099) return true;
  }
  return false;
}

/**
 * Extracts likely OTP / verification codes (4–8 digits) from email text/HTML.
 */
export function extractOtpCodes(text?: string, html?: string): string[] {
  const combined = [text ?? '', html ? stripHtmlTags(html) : ''].join('\n');
  if (!combined.trim()) return [];

  const found = new Set<string>();

  for (const match of combined.matchAll(OTP_KEYWORD_PATTERN)) {
    const code = match[1];
    if (code && !isLikelyYearOrNoise(code)) {
      found.add(code);
    }
  }

  // Fallback: standalone 6-digit codes if no keyword-adjacent code was found
  if (found.size === 0) {
    for (const match of combined.matchAll(STANDALONE_OTP_PATTERN)) {
      const code = match[1];
      if (code) found.add(code);
    }
  }

  return Array.from(found).slice(0, 3);
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Extracts high-signal confirmation, verification, magic-link, or password-reset
 * URLs from email HTML anchors and plain text. Strictly allows only http(s) URLs.
 */
export function extractActionLinks(text?: string, html?: string): ExtractedActionLink[] {
  const seen = new Set<string>();
  const results: ExtractedActionLink[] = [];

  if (html) {
    const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    for (const match of html.matchAll(anchorRegex)) {
      const rawUrl = match[1]?.replace(/&amp;/gi, '&').trim();
      const rawLabel = stripHtmlTags(match[2] ?? '').trim();
      if (!rawUrl || !isSafeHttpUrl(rawUrl) || seen.has(rawUrl)) continue;
      if (ACTION_URL_KEYWORDS.test(rawUrl) || ACTION_URL_KEYWORDS.test(rawLabel)) {
        seen.add(rawUrl);
        results.push({
          url: rawUrl,
          label: rawLabel || 'Open verification link',
        });
      }
    }
  }

  if (text) {
    const urlRegex = /https?:\/\/[^\s<>"')\]]+/gi;
    for (const match of text.matchAll(urlRegex)) {
      const rawUrl = match[0].replace(/[.,;!?]+$/, '');
      if (!isSafeHttpUrl(rawUrl) || seen.has(rawUrl)) continue;
      if (ACTION_URL_KEYWORDS.test(rawUrl)) {
        seen.add(rawUrl);
        results.push({
          url: rawUrl,
          label: 'Open verification link',
        });
      }
    }
  }

  return results.slice(0, 5);
}

const GMAIL_CLIP_BYTES = 102 * 1024;

export function analyzeEmailHealth(input: {
  spamScore?: number;
  sizeBytes?: number;
  html?: string;
  text?: string;
}): EmailHealthSummary {
  const spamScore = typeof input.spamScore === 'number' ? input.spamScore : null;
  let spamStatus: EmailHealthSummary['spamStatus'] = 'unknown';
  if (spamScore !== null) {
    if (spamScore < 3) spamStatus = 'clean';
    else if (spamScore < 5) spamStatus = 'warning';
    else spamStatus = 'danger';
  }

  const sizeBytes = typeof input.sizeBytes === 'number' ? input.sizeBytes : null;
  const htmlBytes = input.html ? new TextEncoder().encode(input.html).length : 0;
  const effectiveSize = sizeBytes ?? (htmlBytes > 0 ? htmlBytes : null);

  return {
    spamScore,
    spamStatus,
    sizeBytes: effectiveSize,
    gmailClipped: effectiveSize !== null && effectiveSize > GMAIL_CLIP_BYTES,
    hasHtml: Boolean(input.html && input.html.trim().length > 0),
    hasPlainText: Boolean(input.text && input.text.trim().length > 0),
  };
}
