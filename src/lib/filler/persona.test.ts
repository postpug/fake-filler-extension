import { describe, expect, it } from 'vitest';
import { buildTestEmail, generatePersona, generateStrongPassword, slugifyEmailTag } from './persona';

describe('persona generator', () => {
  it('slugifies German diacritics cleanly for email tags', () => {
    expect(slugifyEmailTag('Müller-Lüdenscheidt')).toBe('muller-ludenscheidt');
  });

  it('builds a PostPug plus-addressed email when sandbox email is configured', () => {
    const result = buildTestEmail('staging-a1b2@sandbox.postpug.io', 'Lena', 'Weber', '4821');
    expect(result.usesPostPugSandbox).toBe(true);
    expect(result.email).toBe('staging-a1b2+lena-weber-4821@sandbox.postpug.io');
  });

  it('strips an existing +tag before appending a new persona tag', () => {
    const result = buildTestEmail('staging-a1b2+oldtag@sandbox.postpug.io', 'Max', 'Koch', '9012');
    expect(result.usesPostPugSandbox).toBe(true);
    expect(result.email).toBe('staging-a1b2+max-koch-9012@sandbox.postpug.io');
  });

  it('falls back to RFC 2606 example.org when no sandbox email is configured', () => {
    const result = buildTestEmail('', 'Emma', 'Miller', '1234');
    expect(result.usesPostPugSandbox).toBe(false);
    expect(result.email).toBe('emma-miller-1234@example.org');
  });

  it('generates strong passwords meeting complexity rules', () => {
    const pwd = generateStrongPassword();
    expect(pwd.length).toBeGreaterThanOrEqual(14);
    expect(/[A-Z]/.test(pwd)).toBe(true);
    expect(/[a-z]/.test(pwd)).toBe(true);
    expect(/[0-9]/.test(pwd)).toBe(true);
    expect(/[!@#$%^&*]/.test(pwd)).toBe(true);
  });

  it('generates consistent locale-aware personas', () => {
    const persona = generatePersona({
      locale: 'de-DE',
      sandboxEmail: 'qa-9f2a@sandbox.postpug.io',
    });
    expect(persona.fullName).toBe(`${persona.firstName} ${persona.lastName}`);
    expect(persona.usesPostPugSandbox).toBe(true);
    expect(persona.email).toMatch(/^qa-9f2a\+[a-z-]+-\d{4}@sandbox\.postpug\.io$/);
    expect(persona.country).toBe('Deutschland');
  });
});
