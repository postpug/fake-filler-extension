# Agent Instructions — PostPug Fake Filler (`postpug/fake-filler-extension`)

This public repository hosts **PostPug Fake Filler** (Google Chrome Manifest V3 / WebExtensions, multi-browser ready for Firefox, Edge & Brave) — a smart fake-data form filler with native **PostPug Sandbox Inbox** integration.

## 1. Architecture & Tech Stack

- **Universal Multi-Browser Architecture:** Single shared codebase using **WXT + WebExtensions Manifest V3** targeting **Google Chrome** (primary), **Brave** (Chromium/CWS), **Microsoft Edge**, and **Mozilla Firefox** from one repository.
- **Browser Abstraction Rule:** Always use WXT's cross-browser `browser.*` API instead of raw `chrome.*` calls, and isolate any browser-specific differences (e.g. Chrome `sidePanel` vs. Firefox `sidebar_action`) inside `src/lib/platform/`.
- **UI & Build Stack:** React 19 + TypeScript + Tailwind CSS v4.
- **API Integration:** Direct calls to customer-facing PostPug endpoints (`https://api.postpug.io`) using scoped Inbox API Keys (`ppk_...`) or User JWTs:
  - `GET /api/inboxes/{inboxId}/messages`
  - `GET /api/inboxes/{inboxId}/messages/{messageId}`
  - `GET /api/v1/inboxes/{inboxId}/stream` (SSE `email.received`)
- **Plus-Addressing:** Generate unique addresses using `<alias>-<hash>+<persona-tag>@sandbox.postpug.io` (or RFC 2606 `@example.org` when unauthenticated).

## 2. Critical Rules

### Public Repository — Public Information Only
- Never commit API keys, secrets, internal hostnames, or legacy codenames.
- Use RFC 2606 example domains (`acme.example`, `example.org`) in tests and documentation.

### Privacy-First Permissions
- Keep Manifest V3 permissions minimal (`activeTab`, `scripting`, `storage`, `contextMenus`, `sidePanel`, `notifications`).
- Restrict `host_permissions` to `https://api.postpug.io/*` — do NOT request broad `<all_urls>` host permissions.
- Always render untrusted HTML email previews inside a strictly sandboxed iframe (`sandbox=""` without `allow-scripts`).

### Brand Design System
Align popup, side panel, and options UI with `postpug.io`:
- **Canvas:** `#FAF8F5`, **Surface:** `#FFFFFF`, **Surface 2:** `#F3EFE8`
- **Ink:** `#1C1714`, **Secondary:** `#433B35`, **Muted:** `#6C6158`
- **Accent (Caramel/Amber):** `#B8732A`, hover `#9A5D1F`, soft `#FBF1E4`

### Git Workflow — Pull Requests Only (Mandatory)
- **Never push directly to `main`.**
- For **every session and every change**, create a dedicated feature/fix branch (e.g. `feat/...`, `fix/...`, `docs/...`), commit your changes there, push the branch, and open a **Pull Request** targeting `main`.

### CI/CD & Release Policy
- **Primary CI/CD — GitLab CI (`.gitlab-ci.yml`):** Handles typecheck, unit tests, Playwright multi-browser E2E testing (with screenshots & WebM recordings), and future browser store publishing (Chrome Web Store, Edge Add-ons, Firefox AMO).
- **GitHub Release Assets (`.github/workflows/release.yml`):** Strictly scoped to building and attaching Chrome, Edge, and Firefox `.zip` packages + `SHA256SUMS.txt` and auto-generated changelogs to GitHub Releases on SemVer tags (`vMAJOR.MINOR.PATCH`). Do not move E2E tests or store publishing to GitHub Actions.

## 3. Verification & Visual E2E Previews

Before opening a Pull Request, run typecheck, unit tests, multi-browser builds, and the Playwright E2E suite (Chrome, Edge, and Firefox):

```bash
npm install
npm run compile
npm test
npm run build:all
npm run test:e2e
```

- **Mandatory Session Screenshots / Recordings:** Every session modifying extension UI, form filling, or browser behavior must run `npm run test:e2e` and attach/embed the resulting screenshots (`e2e-artifacts/screenshots/`) and screen recording links (`e2e-artifacts/videos/`) directly in the session report so changes can be reviewed visually.
- **GitLab CI Artifacts:** The `e2e:browsers` job in `.gitlab-ci.yml` runs the full suite and preserves screenshots, WebM recordings, and the Playwright HTML report for 14 days.

## 4. Roadmap Reference

See [`docs/wiki/Concept-and-Roadmap.md`](docs/wiki/Concept-and-Roadmap.md) (published in the [GitHub Wiki](https://github.com/postpug/fake-filler-extension/wiki/Concept-and-Roadmap)) for the full specification and phased implementation checklist.
