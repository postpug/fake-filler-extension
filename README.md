<div align="center">
  <a href="https://postpug.io">
    <img src="docs/assets/postpug-logo.png" alt="PostPug Logo" width="220" />
  </a>

  <h1>PostPug Fake Filler</h1>

  <p>
    <strong>Smart form filler browser extension for Google Chrome, Brave, Vivaldi, Microsoft Edge, Opera, Mozilla Firefox &amp; Apple Safari</strong><br />
    with native <strong>PostPug Sandbox Inbox</strong> integration.
  </p>

  <p>
    <a href="https://github.com/postpug/fake-filler-extension/releases/latest"><img src="https://img.shields.io/github/v/release/postpug/fake-filler-extension?style=for-the-badge&color=B8732A" alt="Latest Release" /></a>
    <a href="https://postpug.io"><img src="https://img.shields.io/badge/Website-postpug.io-181412?style=for-the-badge" alt="Website" /></a>
    <a href="https://docs.postpug.io"><img src="https://img.shields.io/badge/Docs-docs.postpug.io-433B35?style=for-the-badge" alt="Documentation" /></a>
    <a href="https://app.postpug.io"><img src="https://img.shields.io/badge/Dashboard-app.postpug.io-2E6F40?style=for-the-badge" alt="Dashboard" /></a>
  </p>
</div>

---

## What is PostPug?

**[PostPug](https://postpug.io)** is an EU-hosted **Email Delivery & Testing Platform** built for developers, QA teams, and modern engineering organizations. It combines **Live Transactional & Bulk Email Delivery** with **Isolated Email Sandboxes** (dedicated catch-all / plus-addressed test inboxes, HTML & spam checks, and a real-time Inbox API) — starting with a **Free Sandbox plan**.

## Why PostPug Fake Filler?

Traditional fake-filler extensions generate throwaway addresses like `john.doe@example.com` whose confirmation, double opt-in, and password-reset emails disappear into the void. **PostPug Fake Filler** closes the testing loop:

- **One-Click Smart Form Filling (`Alt+Shift+F`):** Detects inputs by `type`, `autocomplete`, `name`, `id`, `placeholder`, and `<label>` (EN & DE) and fills consistent personas including matching strong passwords.
- **Automatic PostPug Plus-Addressing:** Generates unique deliverable sandbox addresses (`<alias>-<hash>+<persona-tag>@sandbox.postpug.io`) so every test signup is unique while landing in the same PostPug inbox — on `localhost`, staging, or live test environments.
- **Built-In Sandbox Inbox Preview:** Connects directly to `https://api.postpug.io` via your scoped Inbox API Key (`ppk_...`, works on the Free plan) and displays the latest captured emails right inside the popup.
- **Multi-Language UI (EN & DE):** Automatically detects your browser language on install (German when `de*`, otherwise English fallback) with a 1-click **`EN | DE`** switcher in the popup and options page.
- **Privacy First:** Minimal Manifest V3 permissions (`activeTab`, `scripting`, `storage`, `contextMenus`, `notifications`) and `host_permissions` strictly scoped to `https://api.postpug.io/*` — zero `<all_urls>` background scraping.

---

## Download & Manual Installation

Grab the latest pre-built `.zip` package for your browser from **[GitHub Releases](https://github.com/postpug/fake-filler-extension/releases/latest)**:

| Browser | Release Asset | How to Load |
| --- | --- | --- |
| **Google Chrome / Brave / Vivaldi / Arc** | `postpug-fake-filler-<version>-chrome.zip` | Unzip → open `chrome://extensions` → enable **Developer mode** → **Load unpacked** |
| **Microsoft Edge** | `postpug-fake-filler-<version>-edge.zip` | Unzip → open `edge://extensions` → enable **Developer mode** → **Load unpacked** |
| **Opera / Opera GX** | `postpug-fake-filler-<version>-chrome.zip` | Unzip → open `opera://extensions` → enable **Developer mode** → **Load unpacked** |
| **Mozilla Firefox (MV3)** | `postpug-fake-filler-<version>-firefox.zip` | Unzip → open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select `manifest.json` |
| **Apple Safari (macOS / iOS)** | *Phase 3 (Xcode WebExtension wrapper)* | Built via `wxt build -b safari` + `xcrun safari-web-extension-converter` — see [Publishing & Browser Store Guide](https://github.com/postpug/fake-filler-extension/wiki/Publishing-and-Store-Guide#8-apple-safari-macos-ios--ipados) |

---

## Development & Unified Build Commands

Built from a single **WXT + React 19 + TypeScript + Tailwind CSS v4** codebase targeting all major browsers uniformly:

```bash
npm install

# Build all browsers (Chrome, Edge & Firefox) at once
npm run build

# Or build a single target browser
npm run build:chrome
npm run build:edge
npm run build:firefox

# Package store-ready .zip archives (all or per browser)
npm run zip
npm run zip:chrome
npm run zip:edge
npm run zip:firefox

# Local dev mode with hot reload
npm run dev:chrome
npm run dev:edge
npm run dev:firefox
```

### Testing (Unit & Multi-Browser E2E)

```bash
# Typecheck + Vitest unit tests
npm run compile
npm test

# Playwright E2E suite (Chrome, Edge & Firefox MV3 + Mozilla addons-linter)
npx playwright install chromium firefox
npm run build
npm run test:e2e
```

Screenshots, WebM screen recordings, and the Playwright HTML report are written to `e2e-artifacts/` (and archived automatically by GitLab CI in the `e2e:browsers` job).

See **[Concept & Architecture](https://github.com/postpug/fake-filler-extension/wiki/Concept-and-Roadmap)** in the GitHub Wiki for the full product concept and technical architecture.

---

## Roadmap

### Phase 1 — MVP (`v1.0.0` Shipped)
- [x] Universal multi-browser scaffold with WXT + React 19 + TypeScript + Tailwind CSS v4 (Chrome, Brave, Edge & Firefox MV3)
- [x] Smart Form Filler engine (EN & DE heuristics, consistent persona, matching strong passwords)
- [x] PostPug Inbox API Key (`ppk_...`) connection + automatic `+tag` plus-addressing
- [x] Popup & Options UI with EN/DE multi-language support (auto-detected from browser, 1-click switcher), recent 5 messages & direct Bug Report links
- [x] Keyboard shortcut (`Alt+Shift+F`) and right-click context menus
- [x] Playwright multi-browser E2E suite (Chrome, Edge, Firefox + Mozilla `addons-linter`) & automated GitHub Releases

### Phase 2 — Live Inbox & Power-User Features
- [x] Chrome Side Panel & Firefox Sidebar with live SSE stream (`email.received`)
- [x] Auto-extract OTP codes (1-click copy) and confirmation links (1-click open)
- [x] Custom field rules & per-domain profiles (e.g. fixed test passwords per staging host)
- [x] Sandboxed HTML email preview + Spam/HTML compatibility summary

### Phase 3 — Growth, Safari, OAuth & Browser Store Launch
- [x] PostPug Account sign-in for workspace & inbox switching (Options & Popup)
- [x] Automated store publishing via GitLab CI (Chrome Web Store, Microsoft Edge Add-ons, Firefox AMO)
- [x] Dedicated product section on `postpug.io` & bilingual guide on `docs.postpug.io`
- [ ] **Opera Add-ons** ([Opera Developer Portal](https://addons.opera.com/developer/)) & **Apple Safari Web Extension** (`wxt build -b safari` + Xcode `safari-web-extension-converter` wrapper for macOS/iOS & App Store Connect — see [Publishing & Browser Store Guide](https://github.com/postpug/fake-filler-extension/wiki/Publishing-and-Store-Guide))

---

## Contributing

**PostPug Fake Filler** is open source and community contributions are very welcome! Whether you want to fix a bug, add smarter form-field heuristics or new locales, build a feature, or add support for an additional browser:

1. **Fork** this repository on GitHub and create a feature or fix branch (`feat/...`, `fix/...`, `docs/...`).
2. **Make your changes** following our privacy-first & cross-browser guidelines (minimal MV3 permissions, `browser.*` APIs, EN & DE UI strings in `src/lib/i18n/index.ts`).
3. **Verify locally** with `npm run compile`, `npm test`, and `npm run build` (plus `npm run test:e2e` for UI or form-filler changes).
4. **Open a Pull Request** targeting `main` — maintainers will review your changes and merge once everything looks good.

Read the full guidelines and requirements in **[CONTRIBUTING.md](CONTRIBUTING.md)** (and check the [Developer Notes](https://github.com/postpug/fake-filler-extension/wiki/Developer-Notes) in the Wiki).

---

## Contributors

Thanks to everyone who helps improve **PostPug Fake Filler**! Contributors are automatically added here when their Pull Requests are merged.

<!-- CONTRIBUTORS:START -->
<table>
  <tr>
    <td align="center" valign="top" width="110">
      <a href="https://github.com/igor-ermentraut">
        <img src="https://github.com/igor-ermentraut.png?size=80" width="64" height="64" alt="igor-ermentraut" style="border-radius:50%" /><br />
        <sub><b>igor-ermentraut</b></sub>
      </a>
    </td>
  </tr>
</table>
<!-- CONTRIBUTORS:END -->

---

## Links

- Extension Wiki (User Manual & Developer Notes): [GitHub Wiki](https://github.com/postpug/fake-filler-extension/wiki)
- Releases: [GitHub Releases](https://github.com/postpug/fake-filler-extension/releases)
- Report a Bug: [Bug Report Form](https://github.com/postpug/fake-filler-extension/issues/new?template=bug_report.yml)
- Website: [https://postpug.io](https://postpug.io)
- Documentation: [https://docs.postpug.io](https://docs.postpug.io)
- PostPug App: [https://app.postpug.io](https://app.postpug.io)

## License

MIT — see [LICENSE](LICENSE).
