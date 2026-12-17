import { describe, expect, it } from 'vitest';
import { analyzeEmailHealth, extractActionLinks, extractOtpCodes } from './extractors';

describe('email extractors & health analyzer', () => {
  it('extracts EN and DE OTP verification codes while ignoring years', () => {
    expect(extractOtpCodes('Copyright 2026 Acme. Your verification code is 482910.')).toEqual(['482910']);
    expect(extractOtpCodes('Dein Bestätigungscode lautet: 739201')).toEqual(['739201']);
    expect(extractOtpCodes('Copyright 2026 Acme Inc.')).toEqual([]);
  });

  it('extracts confirmation links and blocks unsafe javascript: URLs', () => {
    const html = `
      <p>Welcome!</p>
      <a href="javascript:alert(1)">Verify XSS</a>
      <a href="https://acme.example/verify?token=abc123&amp;lang=de">Konto bestätigen</a>
      <a href="https://acme.example/privacy">Privacy Policy</a>
    `;
    const links = extractActionLinks('', html);
    expect(links).toHaveLength(1);
    expect(links[0]).toEqual({
      url: 'https://acme.example/verify?token=abc123&lang=de',
      label: 'Konto bestätigen',
    });
  });

  it('computes spam status and Gmail 102 KB clipping warning', () => {
    const clean = analyzeEmailHealth({ spamScore: 0.4, sizeBytes: 14_820, html: '<p>Hi</p>', text: 'Hi' });
    expect(clean.spamStatus).toBe('clean');
    expect(clean.gmailClipped).toBe(false);

    const clipped = analyzeEmailHealth({ spamScore: 5.8, sizeBytes: 120_000, html: '<p>Big</p>' });
    expect(clipped.spamStatus).toBe('danger');
    expect(clipped.gmailClipped).toBe(true);
  });
});
