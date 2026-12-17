export type FillerLocale = 'de-DE' | 'en-US';

export interface PostPugSettings {
  apiKey: string;
  inboxId: string;
  sandboxEmail: string;
  apiBaseUrl: string;
  locale: FillerLocale;
  fillEmptyOnly: boolean;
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
  generatedAt: string;
}

export const DEFAULT_SETTINGS: PostPugSettings = {
  apiKey: '',
  inboxId: '',
  sandboxEmail: '',
  apiBaseUrl: 'https://api.postpug.io',
  locale: 'de-DE',
  fillEmptyOnly: false,
};

const SETTINGS_KEY = 'postpug_settings';
const LAST_PERSONA_KEY = 'postpug_last_persona';

export async function getSettings(): Promise<PostPugSettings> {
  const result = await browser.storage.local.get(SETTINGS_KEY);
  const stored = result[SETTINGS_KEY] as Partial<PostPugSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
  };
}

export async function saveSettings(partial: Partial<PostPugSettings>): Promise<PostPugSettings> {
  const current = await getSettings();
  const next: PostPugSettings = {
    ...current,
    ...partial,
    apiKey: (partial.apiKey ?? current.apiKey).trim(),
    inboxId: (partial.inboxId ?? current.inboxId).trim(),
    sandboxEmail: (partial.sandboxEmail ?? current.sandboxEmail).trim(),
    apiBaseUrl: (partial.apiBaseUrl ?? current.apiBaseUrl).trim().replace(/\/+$/, '') || DEFAULT_SETTINGS.apiBaseUrl,
  };
  await browser.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export async function getLastPersona(): Promise<GeneratedPersona | null> {
  const result = await browser.storage.local.get(LAST_PERSONA_KEY);
  return (result[LAST_PERSONA_KEY] as GeneratedPersona | undefined) ?? null;
}

export async function saveLastPersona(persona: GeneratedPersona): Promise<void> {
  await browser.storage.local.set({ [LAST_PERSONA_KEY]: persona });
}
