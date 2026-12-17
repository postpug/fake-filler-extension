# Developer Notes — PostPug Fake Filler

Technical reference for contributing to, building, testing, and releasing **PostPug Fake Filler**.

---

## 1. Architecture Overview (Universal Multi-Browser MV3)

PostPug Fake Filler uses **WXT + React 19 + TypeScript + Tailwind CSS v4** targeting **WebExtensions Manifest V3** from a single shared codebase (95%+ shared code across Google Chrome, Brave, Microsoft Edge, and Mozilla Firefox):

```text
src/
├── entrypoints/
│   ├── background.ts        # MV3 service worker (install detection, serialized context menus, shortcut, messaging)
│   ├── filler.ts            # Unlisted on-demand script injected via activeTab + browser.scripting
│   ├── popup/               # Toolbar popup UI (EN|DE switcher, Fill Form, Last Persona, Sandbox Inbox)
│   └── options/             # Settings UI (PostPug Sandbox connection, i18n, locale, Feedback & Support)
├── lib/
│   ├── filler/
│   │   ├── persona.ts       # Locale-aware persona & PostPug +tag email generator
│   │   └── dom-filler.ts    # EN/DE field heuristics + native value setters for React/Vue/Angular inputs
│   ├── i18n/index.ts        # Zero-permission browser language detector & EN/DE translation dictionary
│   ├── platform/storage.ts  # Typed browser.storage.local wrapper
│   ├── postpug-api.ts       # Direct REST client for https://api.postpug.io (X-API-Key: ppk_...)
│   └── support.ts           # Pre-filled GitHub Issue Form & Wiki URL builders
└── public/icon/             # Extension icons (16, 32, 48, 96, 128px)
```

### Privacy-First Script Injection
- `src/entrypoints/filler.ts` is intentionally a WXT **unlisted script** (`defineUnlistedScript`) rather than a declarative `content.ts` with `matches: ['<all_urls>']`.
- As a result, generated manifests keep `host_permissions` strictly limited to `["https://api.postpug.io/*"]` and rely on `activeTab` + `scripting` only when the user explicitly triggers a fill.
- Always use WXT's cross-browser `browser.*` API instead of raw `chrome.*` calls.

---

## 2. Unified Build, Dev & Package Commands

```bash
npm install

# Build all browsers (Chrome, Edge & Firefox MV3)
npm run build

# Build a single browser target
npm run build:chrome
npm run build:edge
npm run build:firefox

# Create store-ready .zip archives (all or per browser)
npm run zip
npm run zip:chrome
npm run zip:edge
npm run zip:firefox

# Hot-reload dev mode
npm run dev:chrome
npm run dev:edge
npm run dev:firefox
```

Outputs are generated under `.output/{chrome,edge,firefox}-mv3/` (ignored by Git).

---

## 3. Testing (Unit & Multi-Browser E2E)

```bash
# TypeScript typecheck + Vitest unit tests (happy-dom)
npm run compile
npm test

# Playwright E2E suite (Chrome, Edge, Firefox MV3 + Mozilla addons-linter)
npx playwright install chromium firefox
npm run build
npm run test:e2e
```

### What the E2E Suite Covers (`e2e/`)
- **Chrome & Edge (`e2e/chromium-extension.spec.ts`):** Loads the unpacked `.output/{chrome,edge}-mv3` extension, verifies MV3 service worker registration, configures PostPug Sandbox in Options, tests API connection (via intercepted `https://api.postpug.io`), fills a local German registration form (`e2e/fixtures/test-server.ts`), verifies `+tag` email & captured confirmation email in Popup, switches EN → DE, and checks Bug Report link pre-fill.
- **Firefox (`e2e/firefox-extension.spec.ts`):** Runs Mozilla's official `addons-linter` against `.output/firefox-mv3` (asserts `0 errors`) and verifies the built `firefox-mv3/filler.js` bundle inside Playwright Firefox (Gecko).
- **Visual Artifacts:** PNG screenshots, WebM screen recordings, and the Playwright HTML report are saved under `e2e-artifacts/`.

---

## 4. CI/CD & Release Workflow

| Pipeline | File | Responsibility |
| --- | --- | --- |
| **GitLab CI** *(Primary)* | `.gitlab-ci.yml` | `verify:extension` (compile, unit tests, multi-browser builds), `e2e:browsers` (Playwright Chrome/Edge/Firefox + 14-day screenshot/video artifacts), and future browser store publishing |
| **GitHub Actions** *(Release Assets)* | `.github/workflows/release.yml` | Triggered on SemVer tags (`v*.*.*`): syncs `package.json` version, runs compile + unit tests, builds & zips Chrome/Edge/Firefox packages + `SHA256SUMS.txt`, and publishes them with an auto-generated changelog to GitHub Releases |

### Git Workflow (Pull Requests Only)
- **Never push directly to `main`.**
- Create a feature/fix/docs branch, run `npm run compile`, `npm test`, `npm run build`, and `npm run test:e2e`, push the branch, and open a Pull Request targeting `main`.
- To cut a new release after merging to `main`, create and push an annotated SemVer tag (e.g. `git tag -a v1.1.0 -m "Release v1.1.0" && git push origin v1.1.0`).
