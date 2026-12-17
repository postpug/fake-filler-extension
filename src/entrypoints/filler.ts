import { fillDocumentForms, fillEmailOnly, type FillSummary } from '../lib/filler/dom-filler';
import type { CustomFieldRule, GeneratedPersona } from '../lib/platform/storage';

export type FillerMessage =
  | {
      type: 'POSTPUG_FILL_FORM';
      persona: GeneratedPersona;
      fillEmptyOnly: boolean;
      customFieldRules?: CustomFieldRule[];
    }
  | { type: 'POSTPUG_FILL_EMAIL'; email: string };

export type FillerResponse =
  | { ok: true; summary: FillSummary }
  | { ok: true; emailFilled: boolean }
  | { ok: false; error: string };

declare global {
  interface Window {
    __postpugFillerRegistered?: boolean;
  }
}

export default defineUnlistedScript(() => {
  if (window.__postpugFillerRegistered) return;
  window.__postpugFillerRegistered = true;

  browser.runtime.onMessage.addListener((rawMessage: unknown) => {
    const message = rawMessage as FillerMessage | undefined;
    if (!message || typeof message !== 'object') return;

    if (message.type === 'POSTPUG_FILL_FORM') {
      const summary = fillDocumentForms(document, message.persona, {
        fillEmptyOnly: message.fillEmptyOnly,
        customFieldRules: message.customFieldRules,
      });
      return Promise.resolve({ ok: true, summary } satisfies FillerResponse);
    }

    if (message.type === 'POSTPUG_FILL_EMAIL') {
      const emailFilled = fillEmailOnly(document, message.email);
      return Promise.resolve({ ok: true, emailFilled } satisfies FillerResponse);
    }
  });
});
