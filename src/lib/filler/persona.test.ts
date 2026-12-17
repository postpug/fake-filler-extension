import { describe, expect, it } from 'vitest';
import {
  buildTestEmail,
  generateCommercialRegister,
  generateGermanTestIban,
  generatePersona,
  generateStrongPassword,
  generateTaxId,
  generateVatId,
  slugifyEmailTag,
} from './persona';

function verifyIbanMod97(iban: string): boolean {
  const cleaned = iban.replace(/\s+/g, '').toUpperCase();
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  let remainder = 0;
  for (let i = 0; i < numeric.length; i++) {
    remainder = (remainder * 10 + Number(numeric[i])) % 97;
  }
  return remainder === 1;
}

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

  it('generates syntactically valid German SEPA test IBANs passing ISO 7064 Mod-97-10', () => {
    expect(generateGermanTestIban('0532013000')).toBe('DE89370400440532013000');
    for (let i = 0; i < 10; i++) {
      const iban = generateGermanTestIban();
      expect(iban).toMatch(/^DE\d{20}$/);
      expect(verifyIbanMod97(iban)).toBe(true);
    }
  });

  it('generates locale-aware VAT IDs, tax IDs, and commercial register numbers', () => {
    expect(generateVatId('de-DE')).toMatch(/^DE[1-9]\d{8}$/);
    expect(generateVatId('en-US')).toMatch(/^US[1-9]\d{8}$/);
    expect(generateTaxId('de-DE')).toMatch(/^[1-9]\d{2}\/\d{3}\/\d{5}$/);
    expect(generateTaxId('en-US')).toMatch(/^\d{2}-\d{7}$/);
    expect(generateCommercialRegister('de-DE')).toMatch(/^HRB \d{5} B$/);
    expect(generateCommercialRegister('en-US')).toMatch(/^C\d{7}$/);
  });

  it('generates consistent locale-aware personas including B2B and SEPA fields', () => {
    const persona = generatePersona({
      locale: 'de-DE',
      sandboxEmail: 'qa-9f2a@sandbox.postpug.io',
    });
    expect(persona.fullName).toBe(`${persona.firstName} ${persona.lastName}`);
    expect(persona.usesPostPugSandbox).toBe(true);
    expect(persona.email).toMatch(/^qa-9f2a\+[a-z-]+-\d{4}@sandbox\.postpug\.io$/);
    expect(persona.country).toBe('Deutschland');
    expect(persona.countryCode).toBe('DE');
    expect(persona.vatId).toMatch(/^DE[1-9]\d{8}$/);
    expect(persona.taxId).toMatch(/^[1-9]\d{2}\/\d{3}\/\d{5}$/);
    expect(persona.commercialRegister).toMatch(/^HRB \d{5} B$/);
    expect(persona.iban).toMatch(/^DE\d{20}$/);
    expect(verifyIbanMod97(persona.iban)).toBe(true);
    expect(persona.bic).toBe('COBADEFFXXX');
    expect(persona.accountHolder).toBe(persona.fullName);
    expect(persona.state).toBeTruthy();
    expect(persona.stateCode).toBeTruthy();
    expect(persona.addressLine2).toBeTruthy();
    expect(persona.jobTitle).toBeTruthy();
    expect(persona.salutation).toBeTruthy();
  });
});
