import { describe, expect, it } from 'vitest';
import {
  defaultFillerLocaleForLanguage,
  detectBrowserLanguage,
  resolveUiLanguage,
  t,
} from './index';

describe('i18n language detection & translations', () => {
  it('detects German variants and falls back to English for other locales', () => {
    expect(detectBrowserLanguage('de')).toBe('de');
    expect(detectBrowserLanguage('de-DE')).toBe('de');
    expect(detectBrowserLanguage('de-AT')).toBe('de');
    expect(detectBrowserLanguage('de_CH')).toBe('de');

    expect(detectBrowserLanguage('en-US')).toBe('en');
    expect(detectBrowserLanguage('fr-FR')).toBe('en');
    expect(detectBrowserLanguage('ja-JP')).toBe('en');
    expect(detectBrowserLanguage('')).toBe('en');
  });

  it('respects explicit user override over auto-detected browser language', () => {
    expect(resolveUiLanguage('auto', 'de-DE')).toBe('de');
    expect(resolveUiLanguage('auto', 'es-ES')).toBe('en');
    expect(resolveUiLanguage('en', 'de-DE')).toBe('en');
    expect(resolveUiLanguage('de', 'en-US')).toBe('de');
  });

  it('maps UI language to matching default filler locale', () => {
    expect(defaultFillerLocaleForLanguage('en')).toBe('en-US');
    expect(defaultFillerLocaleForLanguage('de')).toBe('de-DE');
  });

  it('interpolates parameters cleanly in English and German', () => {
    expect(t('en', 'filledFieldsMultiple', { count: 10 })).toBe('Filled 10 fields!');
    expect(t('de', 'filledFieldsMultiple', { count: 10 })).toBe('10 Felder ausgefüllt!');
  });
});
