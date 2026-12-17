import type { DomainProfile, GeneratedPersona } from '../platform/storage';
import { slugifyEmailTag } from './persona';

export function extractHostname(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function hostMatchesPattern(hostname: string, rawPattern: string): boolean {
  const host = hostname.trim().toLowerCase();
  const pattern = rawPattern.trim().toLowerCase();
  if (!host || !pattern) return false;

  if (pattern === host) return true;
  if (pattern.startsWith('*.')) {
    const suffix = pattern.slice(2);
    return host === suffix || host.endsWith(`.${suffix}`);
  }
  return false;
}

export function matchDomainProfile(
  hostname: string,
  profiles: DomainProfile[],
): DomainProfile | null {
  if (!hostname || !profiles.length) return null;

  // Prefer exact host match over wildcard match
  const exact = profiles.find((p) => p.hostPattern.trim().toLowerCase() === hostname.toLowerCase());
  if (exact) return exact;

  return profiles.find((p) => hostMatchesPattern(hostname, p.hostPattern)) ?? null;
}

export function applyDomainProfileToPersona(
  persona: GeneratedPersona,
  profile: DomainProfile | null,
): GeneratedPersona {
  if (!profile) return persona;

  let nextEmail = persona.email;
  const prefix = slugifyEmailTag(profile.emailTagPrefix ?? '');
  if (prefix) {
    const atIdx = nextEmail.indexOf('@');
    if (atIdx > 0) {
      const local = nextEmail.slice(0, atIdx);
      const domain = nextEmail.slice(atIdx + 1);
      const plusIdx = local.indexOf('+');
      if (plusIdx > 0) {
        const base = local.slice(0, plusIdx);
        const tag = local.slice(plusIdx + 1);
        nextEmail = `${base}+${prefix}-${tag}@${domain}`;
      } else {
        nextEmail = `${prefix}-${local}@${domain}`;
      }
    }
  }

  return {
    ...persona,
    email: nextEmail,
    password: profile.fixedPassword?.trim() || persona.password,
    matchedProfileHost: profile.hostPattern,
  };
}
