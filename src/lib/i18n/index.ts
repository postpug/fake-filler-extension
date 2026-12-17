import type { FillerLocale } from '../platform/storage';

export type UiLanguage = 'en' | 'de';
export type UiLanguageSetting = 'auto' | UiLanguage;

export const SUPPORTED_LANGUAGES: readonly UiLanguage[] = ['en', 'de'] as const;

/**
 * Detects the preferred supported UI language from the browser without
 * requiring any extra extension permissions (`browser.i18n.getUILanguage` and
 * `navigator.language` are always available in Chrome, Edge, Brave & Firefox).
 * Falls back strictly to English (`'en'`).
 */
export function detectBrowserLanguage(explicitTag?: string): UiLanguage {
  let raw = explicitTag;

  if (!raw) {
    try {
      const globalBrowser = (globalThis as unknown as {
        browser?: { i18n?: { getUILanguage?: () => string } };
        chrome?: { i18n?: { getUILanguage?: () => string } };
      });
      raw =
        globalBrowser.browser?.i18n?.getUILanguage?.() ||
        globalBrowser.chrome?.i18n?.getUILanguage?.() ||
        (typeof navigator !== 'undefined' ? navigator.language : '');
    } catch {
      raw = '';
    }
  }

  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'de' || normalized.startsWith('de-') || normalized.startsWith('de_')) {
    return 'de';
  }
  return 'en';
}

export function resolveUiLanguage(
  setting: UiLanguageSetting | undefined,
  explicitBrowserTag?: string,
): UiLanguage {
  if (setting === 'en' || setting === 'de') {
    return setting;
  }
  return detectBrowserLanguage(explicitBrowserTag);
}

export function defaultFillerLocaleForLanguage(lang: UiLanguage): FillerLocale {
  return lang === 'de' ? 'de-DE' : 'en-US';
}

const EN_MESSAGES = {
  // Common / Header
  appName: 'PostPug Fake Filler',
  statusSandboxConnected: 'Sandbox connected',
  statusLocalMode: 'Local filler mode',
  settingsTitle: 'Settings',
  docsLink: 'Docs',
  shortcutHint: 'Shortcut: Alt+Shift+F',

  // Popup actions & feedback
  fillForm: 'Fill Form',
  filling: 'Filling…',
  newEmail: 'New Email',
  filledFieldsSingle: 'Filled 1 field!',
  filledFieldsMultiple: 'Filled {count} fields!',
  noFillableFields: 'No fillable form fields found on this tab.',
  tabAccessError: 'Could not access active tab.',
  freshEmailCopied: 'Generated & copied fresh test email.',

  // Last Persona
  lastPersona: 'Last Persona',
  copyEmail: 'Copy email',
  copyPassword: 'Copy password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',

  // Sandbox Inbox section
  sandboxInboxTitle: 'PostPug Sandbox Inbox',
  refreshInbox: 'Refresh inbox',
  openInPostPug: 'Open',
  connectPromptPrefix: 'Connect your free',
  connectPromptHighlight: 'PostPug Sandbox Inbox',
  connectPromptSuffix: 'so triggered signup & verification emails land right here.',
  connectButton: 'Connect PostPug Inbox',
  loadingMessages: 'Loading messages…',
  noMessagesYet: 'No emails captured yet. Fill a form to test!',
  noSubject: '(No subject)',
  failedToLoadMessages: 'Failed to load messages',
  timeJustNow: 'just now',
  timeMinutesAgo: '{count}m ago',
  timeHoursAgo: '{count}h ago',
  timeDaysAgo: '{count}d ago',

  // Options page
  optionsSubtitle: 'Connect your PostPug Sandbox Inbox & configure form filling defaults.',
  sandboxSectionTitle: 'PostPug Sandbox Connection',
  sandboxSectionHelpPrefix: 'Copy these values from any Sandbox Inbox in',
  sandboxSectionHelpSuffix: '. Stored locally in your browser only.',
  labelSandboxEmail: 'Dedicated Sandbox Email Address',
  helpSandboxEmailPrefix: 'Each form fill appends a unique plus-tag (e.g.',
  helpSandboxEmailSuffix: ') automatically.',
  labelInboxId: 'Inbox ID',
  labelApiKey: 'Inbox API Key',
  testConnection: 'Test Connection',
  testingConnection: 'Testing…',
  connectionSuccess: 'Connected to PostPug Sandbox API successfully!',
  preferencesSectionTitle: 'Form Filler & Language Preferences',
  labelUiLanguage: 'Extension Language',
  uiLanguageAuto: 'Auto (Browser language, fallback English)',
  uiLanguageEn: 'English',
  uiLanguageDe: 'Deutsch',
  labelPersonaLocale: 'Persona Data Locale',
  personaLocaleEn: 'English (en-US)',
  personaLocaleDe: 'Deutsch (de-DE)',
  labelFillEmptyOnly: 'Only fill empty fields (preserve values you already typed)',
  saveSettings: 'Save Settings',
  settingsSaved: 'Settings saved!',

  // Context menu
  contextFillForm: 'Fill Form with PostPug',
  contextFillEmail: 'Insert PostPug Email Only',

  // Support & Bug Reports
  reportBug: 'Report a Bug',
  requestFeature: 'Request a Feature',
  userManual: 'User Manual',
  feedbackSectionTitle: 'Feedback & Bug Reports',
  feedbackSectionDesc:
    'Found a form that did not fill properly or ran into a bug? Open our pre-filled GitHub Bug Report form directly — your extension version is attached automatically.',

  // Phase 2: Live Inbox Side Panel
  openLiveInbox: 'Live Inbox',
  sidePanelTitle: 'PostPug Live Inbox',
  sseLive: 'Live (SSE)',
  sseConnecting: 'Connecting…',
  sseOffline: 'Offline',
  filterAll: 'All emails',
  filterLastPersona: 'Last persona',
  detectedOtp: 'Verification Code',
  copyOtp: 'Copy code',
  detectedLinks: 'Quick Actions',
  viewHtml: 'HTML Preview',
  viewText: 'Plain Text',
  spamClean: 'Spam {score} · Clean',
  spamWarning: 'Spam {score} · Caution',
  spamDanger: 'Spam {score} · High',
  gmailClipWarning: 'Over 102 KB (Gmail clips)',
  sizeOk: '{kb} KB',
  selectMessagePrompt: 'Select an email to inspect OTP codes, confirmation links, and HTML preview.',
  loadingMessageDetail: 'Loading email…',

  // Phase 2: Domain Profiles & Custom Rules
  domainProfilesTitle: 'Domain Profiles & Custom Field Rules',
  domainProfilesDesc:
    'Define fixed test passwords, email tag prefixes, or custom field overrides per host (e.g. localhost or *.staging.acme.example).',
  labelHostPattern: 'Host Pattern',
  labelFixedPassword: 'Fixed Password (optional)',
  labelTagPrefix: 'Email Tag Prefix (optional)',
  labelCustomRules: 'Custom Field Rules (one per line: fieldPattern=value)',
  addProfile: 'Add Domain Profile',
  removeProfile: 'Remove',
  noProfilesYet: 'No domain profiles configured yet.',

  // Phase 3: Account Sign-In & Workspace/Inbox Switcher
  authTabApiKey: 'Inbox API Key',
  authTabAccount: 'PostPug Account',
  labelAccountEmail: 'PostPug Account Email',
  labelAccountPassword: 'Password',
  signInButton: 'Sign in to PostPug',
  signingIn: 'Signing in…',
  signOutButton: 'Sign out',
  signedInAs: 'Signed in as {email}',
  labelWorkspace: 'Workspace',
  labelActiveInbox: 'Active Sandbox Inbox',
  switchInboxLabel: 'Inbox',
} as const;

export type MessageKey = keyof typeof EN_MESSAGES;

const DE_MESSAGES: Record<MessageKey, string> = {
  // Common / Header
  appName: 'PostPug Fake Filler',
  statusSandboxConnected: 'Sandbox verbunden',
  statusLocalMode: 'Lokaler Filler-Modus',
  settingsTitle: 'Einstellungen',
  docsLink: 'Doku',
  shortcutHint: 'Shortcut: Alt+Shift+F',

  // Popup actions & feedback
  fillForm: 'Formular füllen',
  filling: 'Fülle aus…',
  newEmail: 'Neue E-Mail',
  filledFieldsSingle: '1 Feld ausgefüllt!',
  filledFieldsMultiple: '{count} Felder ausgefüllt!',
  noFillableFields: 'Keine ausfüllbaren Formularfelder auf diesem Tab gefunden.',
  tabAccessError: 'Kein Zugriff auf den aktiven Tab möglich.',
  freshEmailCopied: 'Neue Test-E-Mail generiert & kopiert.',

  // Last Persona
  lastPersona: 'Letzte Persona',
  copyEmail: 'E-Mail kopieren',
  copyPassword: 'Passwort kopieren',
  showPassword: 'Passwort anzeigen',
  hidePassword: 'Passwort verbergen',

  // Sandbox Inbox section
  sandboxInboxTitle: 'PostPug Sandbox Inbox',
  refreshInbox: 'Postfach aktualisieren',
  openInPostPug: 'Öffnen',
  connectPromptPrefix: 'Verbinde deine kostenlose',
  connectPromptHighlight: 'PostPug Sandbox Inbox',
  connectPromptSuffix: ', damit ausgelöste Registrierungs- & Bestätigungsmails direkt hier landen.',
  connectButton: 'PostPug Inbox verbinden',
  loadingMessages: 'Lade Nachrichten…',
  noMessagesYet: 'Noch keine E-Mails eingegangen. Fülle ein Formular zum Testen aus!',
  noSubject: '(Kein Betreff)',
  failedToLoadMessages: 'Nachrichten konnten nicht geladen werden',
  timeJustNow: 'gerade eben',
  timeMinutesAgo: 'vor {count} Min.',
  timeHoursAgo: 'vor {count} Std.',
  timeDaysAgo: 'vor {count} T.',

  // Options page
  optionsSubtitle: 'Verbinde deine PostPug Sandbox Inbox und konfiguriere Sprache & Formular-Defaults.',
  sandboxSectionTitle: 'PostPug Sandbox-Verbindung',
  sandboxSectionHelpPrefix: 'Kopiere diese Werte aus einer beliebigen Sandbox Inbox in',
  sandboxSectionHelpSuffix: '. Speicherung erfolgt ausschließlich lokal im Browser.',
  labelSandboxEmail: 'Dedizierte Sandbox-E-Mail-Adresse',
  helpSandboxEmailPrefix: 'Jedes Ausfüllen hängt automatisch ein eindeutiges Plus-Tag an (z. B.',
  helpSandboxEmailSuffix: ').',
  labelInboxId: 'Inbox-ID',
  labelApiKey: 'Inbox API-Key',
  testConnection: 'Verbindung testen',
  testingConnection: 'Teste…',
  connectionSuccess: 'Erfolgreich mit der PostPug Sandbox API verbunden!',
  preferencesSectionTitle: 'Sprache & Formular-Einstellungen',
  labelUiLanguage: 'Sprache der Extension',
  uiLanguageAuto: 'Automatisch (Browser-Sprache, Fallback Englisch)',
  uiLanguageEn: 'English',
  uiLanguageDe: 'Deutsch',
  labelPersonaLocale: 'Sprache der Testdaten (Persona)',
  personaLocaleEn: 'English (en-US)',
  personaLocaleDe: 'Deutsch (de-DE)',
  labelFillEmptyOnly: 'Nur leere Felder ausfüllen (bereits eingetragene Werte behalten)',
  saveSettings: 'Einstellungen speichern',
  settingsSaved: 'Einstellungen gespeichert!',

  // Context menu
  contextFillForm: 'Formular mit PostPug füllen',
  contextFillEmail: 'Nur PostPug-E-Mail einfügen',

  // Support & Bug Reports
  reportBug: 'Fehler melden',
  requestFeature: 'Feature vorschlagen',
  userManual: 'Handbuch',
  feedbackSectionTitle: 'Feedback & Fehler melden',
  feedbackSectionDesc:
    'Ein Formular wurde nicht richtig ausgefüllt oder du hast einen Fehler entdeckt? Öffne direkt unser vorausgefülltes GitHub-Fehlerformular – deine Extension-Version wird automatisch eingetragen.',

  // Phase 2: Live Inbox Side Panel
  openLiveInbox: 'Live Inbox',
  sidePanelTitle: 'PostPug Live Inbox',
  sseLive: 'Live (SSE)',
  sseConnecting: 'Verbinde…',
  sseOffline: 'Offline',
  filterAll: 'Alle E-Mails',
  filterLastPersona: 'Letzte Persona',
  detectedOtp: 'Bestätigungscode',
  copyOtp: 'Code kopieren',
  detectedLinks: 'Schnellaktionen',
  viewHtml: 'HTML-Vorschau',
  viewText: 'Klartext',
  spamClean: 'Spam {score} · OK',
  spamWarning: 'Spam {score} · Achtung',
  spamDanger: 'Spam {score} · Hoch',
  gmailClipWarning: 'Über 102 KB (Gmail kürzt)',
  sizeOk: '{kb} KB',
  selectMessagePrompt: 'Wähle eine E-Mail aus, um OTP-Codes, Bestätigungslinks und HTML-Vorschau anzuzeigen.',
  loadingMessageDetail: 'Lade E-Mail…',

  // Phase 2: Domain Profiles & Custom Rules
  domainProfilesTitle: 'Domain-Profile & eigene Feldregeln',
  domainProfilesDesc:
    'Lege feste Test-Passwörter, E-Mail-Tag-Präfixe oder eigene Feld-Werte pro Host fest (z. B. localhost oder *.staging.acme.example).',
  labelHostPattern: 'Host-Muster',
  labelFixedPassword: 'Festes Passwort (optional)',
  labelTagPrefix: 'E-Mail-Tag-Präfix (optional)',
  labelCustomRules: 'Eigene Feldregeln (eine pro Zeile: feldMuster=wert)',
  addProfile: 'Domain-Profil hinzufügen',
  removeProfile: 'Entfernen',
  noProfilesYet: 'Noch keine Domain-Profile angelegt.',

  // Phase 3: Account Sign-In & Workspace/Inbox Switcher
  authTabApiKey: 'Inbox API-Key',
  authTabAccount: 'PostPug Account',
  labelAccountEmail: 'PostPug Account E-Mail',
  labelAccountPassword: 'Passwort',
  signInButton: 'Bei PostPug anmelden',
  signingIn: 'Melde an…',
  signOutButton: 'Abmelden',
  signedInAs: 'Angemeldet als {email}',
  labelWorkspace: 'Workspace',
  labelActiveInbox: 'Aktive Sandbox Inbox',
  switchInboxLabel: 'Inbox',
};

const DICTIONARIES: Record<UiLanguage, Record<MessageKey, string>> = {
  en: EN_MESSAGES,
  de: DE_MESSAGES,
};

export function t(
  lang: UiLanguage,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[lang] ?? EN_MESSAGES;
  let text = dict[key] ?? EN_MESSAGES[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}
