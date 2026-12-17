import {
  defaultFillerLocaleForLanguage,
  detectBrowserLanguage,
  type UiLanguageSetting,
} from '../i18n';

export type FillerLocale = 'de-DE' | 'en-US';
export type AuthMode = 'apiKey' | 'account';

export interface WorkspaceSummary {
  id: string;
  name: string;
}

export interface InboxSummary {
  id: string;
  name: string;
  sandboxEmail: string;
}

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
  authMode: AuthMode;
  apiKey: string;
  authToken: string;
  accountEmail: string;
  workspaceId: string;
  workspaces: WorkspaceSummary[];
  availableInboxes: InboxSummary[];
  inboxId: string;
  sandboxEmail: string;
  apiBaseUrl: string;
  uiLanguage: UiLanguageSetting;
  locale: FillerLocale;
  fillEmptyOnly: boolean;
  domainProfiles: DomainProfile[];
}

export interface GeneratedPersona {
  salutation: string;
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  email: string;
  password: string;
  phone: string;
  company: string;
  jobTitle: string;
  vatId: string;
  taxId: string;
  commercialRegister: string;
  street: string;
  houseNumber: string;
  streetAddress: string;
  addressLine2: string;
  postalCode: string;
  city: string;
  state: string;
  stateCode: string;
  country: string;
  countryCode: string;
  birthDate: string; // YYYY-MM-DD
  website: string;
  iban: string;
  bic: string;
  accountHolder: string;
  locale: FillerLocale;
  usesPostPugSandbox: boolean;
  matchedProfileHost?: string;
  generatedAt: string;
}

export const DEFAULT_SETTINGS: PostPugSettings = {
  authMode: 'apiKey',
  apiKey: '',
  authToken: '',
  accountEmail: '',
  workspaceId: '',
  workspaces: [],
  availableInboxes: [],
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
    workspaces: Array.isArray(stored.workspaces) ? stored.workspaces : [],
    availableInboxes: Array.isArray(stored.availableInboxes) ? stored.availableInboxes : [],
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
    workspaces: Array.isArray(existing?.workspaces) ? existing.workspaces : [],
    availableInboxes: Array.isArray(existing?.availableInboxes) ? existing.availableInboxes : [],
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
    authToken: (partial.authToken ?? current.authToken).trim(),
    accountEmail: (partial.accountEmail ?? current.accountEmail).trim(),
    workspaceId: (partial.workspaceId ?? current.workspaceId).trim(),
    inboxId: (partial.inboxId ?? current.inboxId).trim(),
    sandboxEmail: (partial.sandboxEmail ?? current.sandboxEmail).trim(),
    apiBaseUrl:
      (partial.apiBaseUrl ?? current.apiBaseUrl).trim().replace(/\/+$/, '') ||
      DEFAULT_SETTINGS.apiBaseUrl,
    workspaces: Array.isArray(partial.workspaces) ? partial.workspaces : current.workspaces,
    availableInboxes: Array.isArray(partial.availableInboxes)
      ? partial.availableInboxes
      : current.availableInboxes,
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
