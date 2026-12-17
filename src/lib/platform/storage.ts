import {
  defaultFillerLocaleForLanguage,
  detectBrowserLanguage,
  type UiLanguageSetting,
} from '../i18n';

export type FillerLocale = 'de-DE' | 'en-US';

export interface CustomFieldRule {
  pattern: string;
  value: string;
}

export interface DomainProfile {
  id: string;
  hostPattern: string;
  fixedPassword?: string;
  emailTagPrefix?: string;
  customFieldRules: CustomFieldRule[];
}

export interface PostPugSettings {
  apiKey: string;
  inboxId: string;
  sandboxEmail: string;
  apiBaseUrl: string;
  uiLanguage: UiLanguageSetting;
  locale: FillerLocale;
  fillEmptyOnly: boolean;
  domainProfiles: DomainProfile[];
}

export interface GeneratedPersona {
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  company: string;
  street: string;
  houseNumber: string;
  streetAddress: string;
  postalCode: string;
  city: string;
  country: string;
  birthDate: string; // YYYY-MM-DD
  website: string;
  locale: FillerLocale;
  usesPostPugSandbox: boolean;
  matchedProfileHost?: string;
  generatedAt: string;
}

export const DEFAULT_SETTINGS: PostPugSettings = {
  apiKey: '',
  inboxId: '',
  sandboxEmail: '',
  apiBaseUrl: 'https://api.postpug.io',
  uiLanguage: 'auto',
  locale: 'en-US',
  fillEmptyOnly: false,
  domainProfiles: [],
};

export const SETTINGS_STORAGE_KEY = 'postpug_settings';
const LAST_PERSONA_KEY = 'postpug_last_persona';

export async function getSettings(): Promise<PostPugSettings> {
  const result = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
  const stored = result[SETTINGS_STORAGE_KEY] as Partial<PostPugSettings> | undefined;
  if (!stored) {
    const detected = detectBrowserLanguage();
    return {
      ...DEFAULT_SETTINGS,
      uiLanguage: 'auto',
      locale: defaultFillerLocaleForLanguage(detected),
    };
  }
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    domainProfiles: Array.isArray(stored.domainProfiles) ? stored.domainProfiles : [],
  };
}

/**
 * Called on extension installation to initialize settings using the browser's
 * UI language (German when `de*`, otherwise English fallback) without
 * overwriting any settings the user already configured.
 */
export async function initializeSettingsOnInstall(): Promise<PostPugSettings> {
  const result = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
  const existing = result[SETTINGS_STORAGE_KEY] as Partial<PostPugSettings> | undefined;
  const detected = detectBrowserLanguage();

  const next: PostPugSettings = {
    ...DEFAULT_SETTINGS,
    uiLanguage: detected,
    locale: defaultFillerLocaleForLanguage(detected),
    ...existing,
    domainProfiles: Array.isArray(existing?.domainProfiles) ? existing.domainProfiles : [],
  };
  await browser.storage.local.set({ [SETTINGS_STORAGE_KEY]: next });
  return next;
}

export async function saveSettings(partial: Partial<PostPugSettings>): Promise<PostPugSettings> {
  const current = await getSettings();
  const next: PostPugSettings = {
    ...current,
    ...partial,
    apiKey: (partial.apiKey ?? current.apiKey).trim(),
    inboxId: (partial.inboxId ?? current.inboxId).trim(),
    sandboxEmail: (partial.sandboxEmail ?? current.sandboxEmail).trim(),
    apiBaseUrl:
      (partial.apiBaseUrl ?? current.apiBaseUrl).trim().replace(/\/+$/, '') ||
      DEFAULT_SETTINGS.apiBaseUrl,
    domainProfiles: Array.isArray(partial.domainProfiles)
      ? partial.domainProfiles
      : current.domainProfiles,
  };
  await browser.storage.local.set({ [SETTINGS_STORAGE_KEY]: next });
  return next;
}

export async function getLastPersona(): Promise<GeneratedPersona | null> {
  const result = await browser.storage.local.get(LAST_PERSONA_KEY);
  return (result[LAST_PERSONA_KEY] as GeneratedPersona | undefined) ?? null;
}

export async function saveLastPersona(persona: GeneratedPersona): Promise<void> {
  await browser.storage.local.set({ [LAST_PERSONA_KEY]: persona });
}
