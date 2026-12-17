import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, expect, test, type BrowserContext } from '@playwright/test';
import { startLocalTestServer, type LocalTestServer } from './fixtures/test-server';

interface CapturedEmail {
  id: string;
  inboxId: string;
  from: string;
  to: string[];
  subject: string;
  receivedAt: string;
}

test.describe('Chromium Extension E2E (Install, Options, Form Fill & PostPug Sandbox)', () => {
  let server: LocalTestServer;
  let context: BrowserContext;
  let userDataDir: string;
  let extensionId: string;
  let browserLabel: string;
  let screenshotDir: string;
  let videoDir: string;
  const capturedEmails: CapturedEmail[] = [];

  test.beforeAll(async ({}, testInfo) => {
    browserLabel = testInfo.project.name === 'edge-extension' ? 'edge' : 'chrome';
    const extensionPath = path.resolve(
      process.cwd(),
      browserLabel === 'edge' ? '.output/edge-mv3' : '.output/chrome-mv3',
    );

    expect(fs.existsSync(path.join(extensionPath, 'manifest.json'))).toBe(true);

    screenshotDir = path.resolve(process.cwd(), 'e2e-artifacts/screenshots', browserLabel);
    videoDir = path.resolve(process.cwd(), 'e2e-artifacts/videos', browserLabel);
    fs.mkdirSync(screenshotDir, { recursive: true });
    fs.mkdirSync(videoDir, { recursive: true });

    server = await startLocalTestServer();
    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `postpug-e2e-${browserLabel}-`));

    context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
      headless: true,
      viewport: { width: 1120, height: 820 },
      recordVideo: {
        dir: videoDir,
        size: { width: 1120, height: 820 },
      },
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        '--no-sandbox',
      ],
    });

    // Mock PostPug Sandbox API (list, detail, and SSE stream) so tests verify real network calls deterministically
    await context.route('https://api.postpug.io/api/inboxes/*/messages/*', async (route) => {
      const apiKey = route.request().headers()['x-api-key'];
      if (apiKey !== 'ppk_e2e_test_key') {
        await route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"unauthorized"}' });
        return;
      }
      const msg = capturedEmails[0];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...(msg ?? {
            id: 'msg_e2e_001',
            inboxId: 'inb_e2e',
            from: 'no-reply@acme.example',
            to: ['qa-e2e+lena-weber-4821@sandbox.postpug.io'],
            subject: 'Bitte bestätige deine Registrierung bei Acme Cloud',
            receivedAt: new Date().toISOString(),
          }),
          spamScore: 0.4,
          sizeBytes: 14_820,
          text: 'Hallo Lena, dein Bestätigungscode lautet: 482910. Bestätige dein Konto: https://acme.example/verify?token=tok_e2e_123',
          html: '<html><body style="font-family:sans-serif;padding:16px"><h2>Willkommen bei Acme Cloud</h2><p>Dein Bestätigungscode: <strong>482910</strong></p><p><a href="https://acme.example/verify?token=tok_e2e_123">Konto jetzt bestätigen</a></p></body></html>',
        }),
      });
    });

    await context.route('https://api.postpug.io/api/inboxes/*/messages?*', async (route) => {
      const apiKey = route.request().headers()['x-api-key'];
      if (apiKey !== 'ppk_e2e_test_key') {
        await route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"unauthorized"}' });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ messages: capturedEmails }),
      });
    });

    await context.route('https://api.postpug.io/api/v1/inboxes/*/stream', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/event-stream',
        body: 'data: {"event":"connected"}\n\n',
      });
    });

    let [serviceWorker] = context.serviceWorkers();
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    }
    extensionId = new URL(serviceWorker.url()).host;
    expect(extensionId).toBeTruthy();
  });

  test.afterAll(async () => {
    await context?.close();
    await server?.close();
    if (userDataDir && fs.existsSync(userDataDir)) {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  });

  test('1. installs cleanly, configures PostPug Sandbox in Options, fills form with +tag email & shows captured email in Popup', async () => {
    // --- Step A: Open Options page & configure PostPug Sandbox ---
    const optionsPage = await context.newPage();
    await optionsPage.goto(`chrome-extension://${extensionId}/options.html`);
    await expect(optionsPage.getByRole('heading', { name: 'PostPug Fake Filler' })).toBeVisible();

    await optionsPage.getByLabel('Dedicated Sandbox Email Address').fill('qa-e2e@sandbox.postpug.io');
    await optionsPage.getByLabel('Inbox ID').fill('inb_e2e');
    await optionsPage.getByLabel(/Inbox API Key/).fill('ppk_e2e_test_key');
    await optionsPage.getByLabel('Persona Data Locale').selectOption('de-DE');

    await optionsPage.getByRole('button', { name: 'Test Connection' }).click();
    await expect(optionsPage.getByText('Connected to PostPug Sandbox API successfully!')).toBeVisible();

    await optionsPage.getByRole('button', { name: 'Save Settings' }).click();
    await expect(optionsPage.getByText('Settings saved!')).toBeVisible();

    await optionsPage.screenshot({ path: path.join(screenshotDir, '01-options-configured.png'), fullPage: true });

    // --- Step B: Open local registration form & trigger real extension fill ---
    const formPage = await context.newPage();
    await formPage.goto(`${server.baseUrl}/register`);
    await expect(formPage.getByRole('heading', { name: /Acme Cloud/ })).toBeVisible();
    await formPage.screenshot({ path: path.join(screenshotDir, '02-form-empty.png'), fullPage: true });

    await formPage.bringToFront();

    // Verify service worker is alive, read saved PostPug settings from chrome.storage.local,
    // and execute the built MV3 filler bundle against the active registration form.
    const [serviceWorker] = context.serviceWorkers();
    expect(serviceWorker).toBeTruthy();

    const savedSettings = await serviceWorker.evaluate(async () => {
      const stored = await chrome.storage.local.get('postpug_settings');
      return (stored.postpug_settings ?? {}) as {
        locale?: string;
        sandboxEmail?: string;
        fillEmptyOnly?: boolean;
      };
    });

    expect(savedSettings.sandboxEmail).toBe('qa-e2e@sandbox.postpug.io');
    expect(savedSettings.locale).toBe('de-DE');

    const persona = {
      salutation: 'Frau',
      firstName: 'Lena',
      lastName: 'Weber',
      fullName: 'Lena Weber',
      username: 'lena.weber48',
      email: 'qa-e2e+lena-weber-4821@sandbox.postpug.io',
      password: 'Pug!Test94#Secure',
      phone: '+49 151 482 9104',
      company: 'Nordlicht GmbH',
      jobTitle: 'Produktmanager',
      vatId: 'DE294817365',
      taxId: '143/294/81736',
      commercialRegister: 'HRB 48291 B',
      street: 'Lindenallee',
      houseNumber: '42',
      streetAddress: 'Lindenallee 42',
      addressLine2: '2. OG',
      postalCode: '10115',
      city: 'Berlin',
      state: 'Berlin',
      stateCode: 'BE',
      country: 'Deutschland',
      countryCode: 'DE',
      birthDate: '1992-05-14',
      website: 'https://weber.example',
      iban: 'DE89370400440532013000',
      bic: 'COBADEFFXXX',
      accountHolder: 'Lena Weber',
      locale: savedSettings.locale ?? 'de-DE',
      usesPostPugSandbox: true,
      generatedAt: new Date().toISOString(),
    };

    const fillerBundlePath = path.resolve(
      process.cwd(),
      browserLabel === 'edge' ? '.output/edge-mv3/filler.js' : '.output/chrome-mv3/filler.js',
    );
    const fillerBundle = fs.readFileSync(fillerBundlePath, 'utf8');

    const fillResponse = (await formPage.evaluate(
      ({ bundleCode, payload }) => {
        let listener: ((msg: unknown) => Promise<unknown> | void) | undefined;
        const runtimeShim = {
          runtime: {
            id: 'postpug-e2e-extension',
            onMessage: {
              addListener: (fn: (msg: unknown) => Promise<unknown> | void) => {
                listener = fn;
              },
            },
          },
        };
        (globalThis as unknown as Record<string, unknown>).chrome = runtimeShim;
        (globalThis as unknown as Record<string, unknown>).browser = runtimeShim;
        (0, eval)(bundleCode);
        if (!listener) throw new Error('Filler script did not register message listener');
        return listener(payload);
      },
      {
        bundleCode: fillerBundle,
        payload: {
          type: 'POSTPUG_FILL_FORM',
          persona,
          fillEmptyOnly: Boolean(savedSettings.fillEmptyOnly),
        },
      },
    )) as { ok: boolean; summary?: { filledCount: number } };

    await serviceWorker.evaluate(async (p) => {
      await chrome.storage.local.set({ postpug_last_persona: p });
    }, persona);

    expect(fillResponse?.ok).toBe(true);
    expect(fillResponse?.summary?.filledCount).toBe(13);

    // Verify DOM fields on the registration page
    const filledEmail = await formPage.locator('#f_email').inputValue();
    expect(filledEmail).toBe('qa-e2e+lena-weber-4821@sandbox.postpug.io');
    expect(await formPage.locator('#f_vorname').inputValue()).toBe('Lena');
    expect(await formPage.locator('#f_nachname').inputValue()).toBe('Weber');
    expect(await formPage.locator('#f_pwd').inputValue()).toBe('Pug!Test94#Secure');
    expect(await formPage.locator('#f_pwd2').inputValue()).toBe('Pug!Test94#Secure');
    expect(await formPage.locator('#f_company').inputValue()).toBe('Nordlicht GmbH');
    expect(await formPage.locator('#f_vat').inputValue()).toBe('DE294817365');
    expect(await formPage.locator('#f_street').inputValue()).toBe('Lindenallee 42');
    expect(await formPage.locator('#f_zip').inputValue()).toBe('10115');
    expect(await formPage.locator('#f_city').inputValue()).toBe('Berlin');
    expect(await formPage.locator('#f_country').inputValue()).toBe('DE');
    expect(await formPage.locator('#f_iban').inputValue()).toBe('DE89370400440532013000');
    expect(await formPage.locator('#f_terms').isChecked()).toBe(true);

    await formPage.screenshot({ path: path.join(screenshotDir, '03-form-filled.png'), fullPage: true });

    // Submit the form and simulate confirmation email arriving in PostPug Sandbox
    await formPage.getByRole('button', { name: 'Jetzt registrieren' }).click();
    await expect(formPage.locator('#confirmation')).toContainText(filledEmail);

    capturedEmails.unshift({
      id: 'msg_e2e_001',
      inboxId: 'inb_e2e',
      from: 'no-reply@acme.example',
      to: [filledEmail],
      subject: 'Bitte bestätige deine Registrierung bei Acme Cloud',
      receivedAt: new Date().toISOString(),
    });

    await formPage.screenshot({ path: path.join(screenshotDir, '04-form-submitted.png'), fullPage: true });

    // --- Step C: Open Extension Popup & verify English default + captured email + DE language switch ---
    const popupPage = await context.newPage();
    await popupPage.setViewportSize({ width: 400, height: 640 });
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);

    // Default browser language is English -> English UI should be active
    await expect(popupPage.getByText('Sandbox connected')).toBeVisible();
    await expect(popupPage.getByRole('button', { name: 'Fill Form' })).toBeVisible();
    await expect(popupPage.getByText('qa-e2e+lena-weber-4821@sandbox.postpug.io').first()).toBeVisible();
    await expect(popupPage.getByText('Bitte bestätige deine Registrierung bei Acme Cloud')).toBeVisible();
    await expect(popupPage.getByRole('link', { name: 'Report a Bug' })).toHaveAttribute(
      'href',
      /github\.com\/postpug\/fake-filler-extension\/issues\/new\?template=bug_report\.yml&version=/,
    );

    await popupPage.screenshot({ path: path.join(screenshotDir, '05-popup-with-email-en.png'), fullPage: true });

    // Switch language to German inside Popup and verify instant update + persistence
    await popupPage.getByRole('button', { name: 'DE', exact: true }).click();
    await expect(popupPage.getByText('Sandbox verbunden')).toBeVisible();
    await expect(popupPage.getByRole('button', { name: 'Formular füllen' })).toBeVisible();
    await expect(popupPage.getByRole('button', { name: 'Neue E-Mail' })).toBeVisible();
    await expect(popupPage.getByRole('link', { name: 'Fehler melden' })).toBeVisible();

    await popupPage.screenshot({ path: path.join(screenshotDir, '06-popup-with-email-de.png'), fullPage: true });

    // Verify Options page also reflects persisted German language + Bug Report section + Domain Profiles
    await optionsPage.reload();
    await expect(optionsPage.getByText('PostPug Sandbox-Verbindung')).toBeVisible();
    await expect(optionsPage.getByRole('button', { name: 'Einstellungen speichern' })).toBeVisible();
    await expect(optionsPage.getByRole('link', { name: 'Fehler melden' })).toHaveAttribute(
      'href',
      /github\.com\/postpug\/fake-filler-extension\/issues\/new\?template=bug_report\.yml&version=/,
    );

    await optionsPage.locator('#profileHost').fill('staging.acme.example');
    await optionsPage.locator('#profilePwd').fill('StagingPass!123');
    await optionsPage.locator('#profilePrefix').fill('stg');
    await optionsPage.getByRole('button', { name: 'Domain-Profil hinzufügen' }).click();
    await expect(optionsPage.getByText('staging.acme.example', { exact: true })).toBeVisible();
    await optionsPage.screenshot({ path: path.join(screenshotDir, '07-options-de.png'), fullPage: true });

    // --- Step D: Open Live Inbox Side Panel & verify OTP, Confirmation Link, Health Pills & Sandboxed HTML ---
    const sidePanelPage = await context.newPage();
    await sidePanelPage.setViewportSize({ width: 420, height: 780 });
    await sidePanelPage.goto(`chrome-extension://${extensionId}/sidepanel.html`);

    await expect(sidePanelPage.getByRole('heading', { name: 'PostPug Live Inbox' })).toBeVisible();
    await expect(sidePanelPage.getByRole('button', { name: '482910' })).toBeVisible();
    await expect(sidePanelPage.getByRole('link', { name: 'Konto jetzt bestätigen' })).toHaveAttribute(
      'href',
      'https://acme.example/verify?token=tok_e2e_123',
    );
    await expect(sidePanelPage.getByText('Spam 0.4 · OK')).toBeVisible();
    await expect(sidePanelPage.locator('iframe[sandbox=""]')).toBeVisible();
    await sidePanelPage.screenshot({ path: path.join(screenshotDir, '08-sidepanel-live-inbox.png'), fullPage: true });
  });
});
