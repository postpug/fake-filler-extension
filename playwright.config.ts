import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  outputDir: './e2e-artifacts/test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e-artifacts/playwright-report', open: 'never' }],
  ],
  use: {
    screenshot: 'on',
    video: 'on',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chrome-extension',
      testMatch: /chromium-extension\.spec\.ts/,
      use: {
        browserName: 'chromium',
      },
    },
    {
      name: 'edge-extension',
      testMatch: /chromium-extension\.spec\.ts/,
      use: {
        browserName: 'chromium',
      },
    },
    {
      name: 'firefox-extension',
      testMatch: /firefox-extension\.spec\.ts/,
      use: {
        browserName: 'firefox',
      },
    },
  ],
});
