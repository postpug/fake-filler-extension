import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startLocalTestServer, type LocalTestServer } from './fixtures/test-server';

test.describe('Firefox MV3 Extension Validation & Gecko Functional E2E', () => {
  let server: LocalTestServer;
  const screenshotDir = path.resolve(process.cwd(), 'e2e-artifacts/screenshots/firefox');

  test.beforeAll(async () => {
    fs.mkdirSync(screenshotDir, { recursive: true });
    server = await startLocalTestServer();
  });

  test.afterAll(async () => {
    await server?.close();
  });

  test('1. passes official Mozilla addons-linter validation for Firefox MV3 installability', () => {
    const firefoxDist = path.resolve(process.cwd(), '.output/firefox-mv3');
    expect(fs.existsSync(path.join(firefoxDist, 'manifest.json'))).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(path.join(firefoxDist, 'manifest.json'), 'utf8'));
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.browser_specific_settings?.gecko?.id).toBe('fake-filler@postpug.io');
    expect(manifest.host_permissions).toEqual(['https://api.postpug.io/*']);

    const linterBin = path.resolve(process.cwd(), 'node_modules/.bin/addons-linter');
    const stdout = execFileSync(linterBin, [firefoxDist, '--output=json'], {
      encoding: 'utf8',
    });
    const report = JSON.parse(stdout) as { summary: { errors: number; warnings: number } };
    expect(report.summary.errors).toBe(0);
  });

  test('2. fills registration form cleanly in Firefox Gecko engine with PostPug plus-addressing', async ({ page }) => {
    await page.setViewportSize({ width: 1120, height: 820 });
    await page.goto(`${server.baseUrl}/register`);
    await expect(page.getByRole('heading', { name: /Acme Cloud/ })).toBeVisible();

    await page.screenshot({ path: path.join(screenshotDir, '01-firefox-form-empty.png'), fullPage: true });

    // Verify the built Firefox MV3 filler bundle executes cleanly inside Firefox Gecko DOM
    const fillerBundle = fs.readFileSync(path.resolve(process.cwd(), '.output/firefox-mv3/filler.js'), 'utf8');
    const summary = await page.evaluate((bundleCode) => {
      let listener: ((msg: unknown) => Promise<unknown> | void) | undefined;
      const runtimeShim = {
        runtime: {
          id: 'fake-filler@postpug.io',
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
      if (!listener) throw new Error('Firefox filler listener did not register');
      return listener({
        type: 'POSTPUG_FILL_FORM',
        fillEmptyOnly: false,
        persona: {
          salutation: 'Herr',
          firstName: 'Jonas',
          lastName: 'Fischer',
          fullName: 'Jonas Fischer',
          username: 'jonas.fischer77',
          email: 'qa-e2e+jonas-fischer-7712@sandbox.postpug.io',
          password: 'Pug!Gecko77#Strong',
          phone: '+49 151 771 2345',
          company: 'Alpenwerk AG',
          jobTitle: 'Technischer Leiter',
          vatId: 'DE318472951',
          taxId: '143/318/47295',
          commercialRegister: 'HRB 77123 B',
          street: 'Gartenweg',
          houseNumber: '12',
          streetAddress: 'Gartenweg 12',
          addressLine2: '3. OG',
          postalCode: '80331',
          city: 'Muenchen',
          state: 'Bayern',
          stateCode: 'BY',
          country: 'Deutschland',
          countryCode: 'DE',
          birthDate: '1990-08-21',
          website: 'https://fischer.example',
          iban: 'DE89370400440532013000',
          bic: 'COBADEFFXXX',
          accountHolder: 'Jonas Fischer',
          locale: 'de-DE',
          usesPostPugSandbox: true,
          generatedAt: new Date().toISOString(),
        },
      });
    }, fillerBundle);

    expect((summary as { ok: boolean; summary: { filledCount: number } }).ok).toBe(true);
    expect((summary as { summary: { filledCount: number } }).summary.filledCount).toBe(13);
    expect(await page.locator('#f_email').inputValue()).toBe('qa-e2e+jonas-fischer-7712@sandbox.postpug.io');
    expect(await page.locator('#f_vat').inputValue()).toBe('DE318472951');
    expect(await page.locator('#f_country').inputValue()).toBe('DE');
    expect(await page.locator('#f_iban').inputValue()).toBe('DE89370400440532013000');
    expect(await page.locator('#f_pwd').inputValue()).toBe('Pug!Gecko77#Strong');
    expect(await page.locator('#f_pwd2').inputValue()).toBe('Pug!Gecko77#Strong');

    await page.screenshot({ path: path.join(screenshotDir, '02-firefox-form-filled.png'), fullPage: true });

    await page.getByRole('button', { name: 'Jetzt registrieren' }).click();
    await expect(page.locator('#confirmation')).toContainText('qa-e2e+jonas-fischer-7712@sandbox.postpug.io');
    await page.screenshot({ path: path.join(screenshotDir, '03-firefox-form-submitted.png'), fullPage: true });
  });
});
