import { describe, expect, it } from 'vitest';
import { fillDocumentForms } from './dom-filler';
import { generatePersona } from './persona';
import { applyDomainProfileToPersona, hostMatchesPattern, matchDomainProfile } from './profiles';
import type { DomainProfile } from '../platform/storage';

const PROFILES: DomainProfile[] = [
  {
    id: 'p1',
    hostPattern: '*.staging.acme.example',
    fixedPassword: 'WildcardPass!1',
    emailTagPrefix: 'stg',
    customFieldRules: [{ pattern: 'promo', value: 'POSTPUG2026' }],
  },
  {
    id: 'p2',
    hostPattern: 'checkout.staging.acme.example',
    fixedPassword: 'ExactPass!2',
    emailTagPrefix: 'chk',
    customFieldRules: [],
  },
];

describe('domain profiles & custom field rules', () => {
  it('matches exact hostnames and wildcard patterns with exact precedence', () => {
    expect(hostMatchesPattern('api.staging.acme.example', '*.staging.acme.example')).toBe(true);
    expect(hostMatchesPattern('other.example', '*.staging.acme.example')).toBe(false);

    expect(matchDomainProfile('app.staging.acme.example', PROFILES)?.id).toBe('p1');
    expect(matchDomainProfile('checkout.staging.acme.example', PROFILES)?.id).toBe('p2');
  });

  it('applies fixed password and email tag prefix to generated persona', () => {
    const base = generatePersona({
      locale: 'de-DE',
      sandboxEmail: 'qa-1234@sandbox.postpug.io',
    });
    const next = applyDomainProfileToPersona(base, PROFILES[0]);
    expect(next.password).toBe('WildcardPass!1');
    expect(next.email).toMatch(/^qa-1234\+stg-[a-z-]+-\d{4}@sandbox\.postpug\.io$/);
    expect(next.matchedProfileHost).toBe('*.staging.acme.example');
  });

  it('applies custom field rules during DOM form filling', () => {
    document.body.innerHTML = `
      <form>
        <input id="f_email" name="email" type="email" />
        <input id="f_promo" name="promo_code" type="text" />
      </form>
    `;
    const persona = generatePersona({ locale: 'en-US' });
    const summary = fillDocumentForms(document, persona, {
      customFieldRules: [{ pattern: 'promo', value: 'POSTPUG2026' }],
    });
    expect(summary.filledCount).toBe(2);
    expect((document.getElementById('f_promo') as HTMLInputElement).value).toBe('POSTPUG2026');
  });
});
