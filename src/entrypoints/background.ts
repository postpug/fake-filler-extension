import { generatePersona } from '../lib/filler/persona';
import { applyDomainProfileToPersona, extractHostname, matchDomainProfile } from '../lib/filler/profiles';
import { resolveUiLanguage, t, type UiLanguage } from '../lib/i18n';
import {
  getSettings,
  initializeSettingsOnInstall,
  saveLastPersona,
  SETTINGS_STORAGE_KEY,
  type GeneratedPersona,
  type PostPugSettings,
} from '../lib/platform/storage';
import type { FillerMessage, FillerResponse } from './filler';

const MENU_FILL_FORM = 'postpug-fill-form';
const MENU_FILL_EMAIL = 'postpug-fill-email';

export type BackgroundRequest =
  | { type: 'ACTION_FILL_ACTIVE_TAB' }
  | { type: 'ACTION_GENERATE_EMAIL' };

export type BackgroundResponse =
  | { ok: true; persona: GeneratedPersona; filledCount: number }
  | { ok: false; error: string };

let menuSyncChain: Promise<void> = Promise.resolve();

function registerContextMenus(lang: UiLanguage): Promise<void> {
  menuSyncChain = menuSyncChain
    .catch(() => undefined)
    .then(async () => {
      try {
        await browser.contextMenus.removeAll();
      } catch {
        // ignore if no menus exist yet
      }

      const items: Array<{ id: string; title: string; contexts: Array<'page' | 'editable'> }> = [
        {
          id: MENU_FILL_FORM,
          title: t(lang, 'contextFillForm'),
          contexts: ['page', 'editable'],
        },
        {
          id: MENU_FILL_EMAIL,
          title: t(lang, 'contextFillEmail'),
          contexts: ['editable'],
        },
      ];

      for (const item of items) {
        await new Promise<void>((resolve) => {
          browser.contextMenus.create(item, () => {
            // Consume lastError if Chrome reports a duplicate during rapid reloads
            void browser.runtime.lastError;
            resolve();
          });
        });
      }
    });

  return menuSyncChain;
}

async function getActiveTab(): Promise<{ id: number; url?: string }> {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab || typeof tab.id !== 'number') {
    throw new Error('No active browser tab found.');
  }
  return { id: tab.id, url: tab.url };
}

async function ensureFillerInjected(tabId: number): Promise<void> {
  await browser.scripting.executeScript({
    target: { tabId },
    files: ['/filler.js'],
  });
}

async function executeFillOnTab(
  tabId: number,
  mode: 'all' | 'email',
  tabUrl?: string,
): Promise<{ persona: GeneratedPersona; filledCount: number }> {
  const settings = await getSettings();
  const hostname = extractHostname(tabUrl);
  const matchedProfile = matchDomainProfile(hostname, settings.domainProfiles);

  const basePersona = generatePersona({
    locale: settings.locale,
    sandboxEmail: settings.sandboxEmail,
  });
  const persona = applyDomainProfileToPersona(basePersona, matchedProfile);

  await ensureFillerInjected(tabId);

  const payload: FillerMessage =
    mode === 'all'
      ? {
          type: 'POSTPUG_FILL_FORM',
          persona,
          fillEmptyOnly: settings.fillEmptyOnly,
          customFieldRules: matchedProfile?.customFieldRules ?? [],
        }
      : { type: 'POSTPUG_FILL_EMAIL', email: persona.email };

  const response = (await browser.tabs.sendMessage(tabId, payload)) as FillerResponse | undefined;
  await saveLastPersona(persona);

  if (response && 'summary' in response) {
    return { persona, filledCount: response.summary.filledCount };
  }
  if (response && 'emailFilled' in response) {
    return { persona, filledCount: response.emailFilled ? 1 : 0 };
  }
  return { persona, filledCount: 0 };
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    void initializeSettingsOnInstall().then((settings) => {
      const lang = resolveUiLanguage(settings.uiLanguage);
      return registerContextMenus(lang);
    });
  });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[SETTINGS_STORAGE_KEY]) return;
    const prevSettings = changes[SETTINGS_STORAGE_KEY].oldValue as Partial<PostPugSettings> | undefined;
    const nextSettings = changes[SETTINGS_STORAGE_KEY].newValue as Partial<PostPugSettings> | undefined;
    const prevLang = resolveUiLanguage(prevSettings?.uiLanguage);
    const nextLang = resolveUiLanguage(nextSettings?.uiLanguage);
    if (prevSettings && prevLang === nextLang) return;
    void registerContextMenus(nextLang);
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    const tabId = tab?.id;
    if (typeof tabId !== 'number') return;

    if (info.menuItemId === MENU_FILL_FORM) {
      void executeFillOnTab(tabId, 'all', tab?.url);
    } else if (info.menuItemId === MENU_FILL_EMAIL) {
      void executeFillOnTab(tabId, 'email', tab?.url);
    }
  });

  browser.commands.onCommand.addListener((command) => {
    if (command !== 'fill-form') return;
    void getActiveTab().then((tab) => executeFillOnTab(tab.id, 'all', tab.url));
  });

  browser.runtime.onMessage.addListener((rawMessage: unknown) => {
    const message = rawMessage as BackgroundRequest | undefined;
    if (!message || typeof message !== 'object') return;

    if (message.type === 'ACTION_FILL_ACTIVE_TAB') {
      return getActiveTab()
        .then((tab) => executeFillOnTab(tab.id, 'all', tab.url))
        .then(({ persona, filledCount }): BackgroundResponse => ({ ok: true, persona, filledCount }))
        .catch((err): BackgroundResponse => ({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to fill active tab.',
        }));
    }

    if (message.type === 'ACTION_GENERATE_EMAIL') {
      return getSettings()
        .then(async (settings) => {
          const persona = generatePersona({
            locale: settings.locale,
            sandboxEmail: settings.sandboxEmail,
          });
          await saveLastPersona(persona);
          return { ok: true, persona, filledCount: 0 } satisfies BackgroundResponse;
        })
        .catch((err): BackgroundResponse => ({
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to generate email.',
        }));
    }
  });
});
