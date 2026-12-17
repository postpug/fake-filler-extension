# PostPug Fake Filler (`postpug/fake-filler-extension`)

> Smart fake-data form filler browser extension for **Google Chrome** (plus Firefox, Edge & Brave via Manifest V3) with native **PostPug Sandbox Inbox** integration.

Fill registration, checkout, and onboarding forms in one click with realistic, consistent fake test personas — and automatically route every triggered confirmation email, OTP code, or magic link straight into your **PostPug Sandbox Inbox** (`app.postpug.io`).

## Why PostPug Fake Filler?

Traditional fake-filler extensions generate throwaway addresses like `john.doe@example.com` whose emails vanish into the void. **PostPug Fake Filler** closes the loop:

- **One-Click Smart Form Filling:** Detects inputs by `type`, `autocomplete`, `name`, `id`, `placeholder`, and `<label>` (EN & DE) and fills consistent personas including matching passwords.
- **Automatic Plus-Addressing:** Generates unique deliverable sandbox addresses (`<alias>-<hash>+<persona-tag>@sandbox.postpug.io`) so every test run is unique while landing in the same PostPug inbox — on `localhost`, staging, or live test environments.
- **Real-Time Inbox & Action Extraction:** Connects to `https://api.postpug.io` using your scoped Inbox API Key (`ppk_...`, works on the Free plan) and streams incoming emails via SSE (`email.received`) to surface OTP codes and confirmation links directly in Chrome.
- **Privacy First:** Minimal Manifest V3 permissions (`activeTab`, `storage`, `sidePanel` / `sidebar_action`, `contextMenus`) — no invasive `<all_urls>` background scraping.
- **Universal Multi-Browser Build:** Built from a single WXT + WebExtensions Manifest V3 codebase targeting **Google Chrome**, **Brave**, **Microsoft Edge**, and **Mozilla Firefox**.

## Development & Multi-Browser Builds

```bash
npm install
npm test

# Build all browsers (Chrome, Edge, Firefox)
npm run build:all

# Run Playwright E2E suite (Chrome, Edge & Firefox) with screenshots & WebM recordings
npx playwright install chromium firefox
npm run test:e2e
```

Screenshots, WebM screen recordings, and the HTML report are written to `e2e-artifacts/` (and archived automatically by GitLab CI in the `e2e:browsers` job).

Load `.output/chrome-mv3/` via `chrome://extensions` (Developer Mode → *Load unpacked*), `.output/edge-mv3/` in Edge, or `.output/firefox-mv3/manifest.json` via `about:debugging` in Firefox.

See [`docs/CONCEPT.md`](docs/CONCEPT.md) for the full product specification, technical architecture, and phased implementation roadmap.

## Links

- Website: [https://postpug.io](https://postpug.io)
- Documentation: [https://docs.postpug.io](https://docs.postpug.io)
- PostPug App: [https://app.postpug.io](https://app.postpug.io)

## License

MIT — see [LICENSE](LICENSE).
