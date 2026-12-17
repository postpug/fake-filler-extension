# Concept: PostPug Fake Filler (`postpug/fake-filler-extension`)

> **Core Idea:** A developer & QA **Fake Filler** browser extension — built for **Google Chrome** first and multi-browser ready for **Firefox, Edge & Brave** (Manifest V3) — that generates realistic, consistent test personas, automatically fills unique **PostPug Sandbox** email addresses via plus-addressing, and surfaces incoming confirmation emails, OTP codes, and magic links directly in PostPug and the browser.

---

## 1. Product Vision & Differentiator

Classic form fillers generate dummy emails such as `john.doe123@example.com` — any triggered signup confirmation, double opt-in, or password reset email disappears.

**PostPug Fake Filler** closes the testing loop:

1. **One Click (or Shortcut):** Fills all fields of a registration or checkout form with a consistent persona (name, street, ZIP, city, phone, company, matching password & confirm-password).
2. **Automatic PostPug Plus-Addressing:** Uses the connected inbox's dedicated sandbox email address with a unique persona tag:
   ```text
   <alias>-<hash>+<persona-tag>@sandbox.postpug.io
   ```
   Example: `staging-a1b2+lena-weber-4821@sandbox.postpug.io`
   - Works on **localhost**, **staging**, and even **external test/live environments** without changing SMTP settings.
   - Guarantees a unique email address on every test run while routing all messages into the same PostPug Sandbox Inbox.
3. **Instant Email Inspection:**
   - All captured messages appear in the connected PostPug Inbox (`https://app.postpug.io`) — including on the **Free plan**.
   - Connects directly to the PostPug Inbox API & SSE stream (`GET /api/v1/inboxes/{inboxId}/stream`) to detect incoming messages for the just-generated address in real time.
   - **Smart Extraction:** Highlights 6-digit OTP / 2FA codes and verification/confirmation links for 1-click copy or navigation.

---

## 2. End-to-End User Flow

```mermaid
sequenceDiagram
    actor Dev as Developer / QA
    participant Page as Test Page (Form)
    participant Ext as PostPug Extension
    participant API as PostPug API (api.postpug.io)

    Dev->>Ext: Click toolbar icon / Shortcut (Alt+Shift+F)
    Ext->>Ext: Generate persona + plus-address<br/>(e.g. qa-9f2a+max-731@sandbox.postpug.io)
    Ext->>Page: Fill form fields incl. matching password
    Dev->>Page: Submit registration form
    Page->>API: Send verification email (SMTP / MX)
    API-->>Ext: SSE Event: email.received
    Ext-->>Dev: Badge / Notification + 1-click link or "Open in PostPug"
```

---

## 3. Core Modules

### A. Smart Form Filling Engine
- **Field Detection Heuristics:** Evaluates `type`, `autocomplete`, `name`, `id`, `placeholder`, `aria-label`, and associated `<label>` elements (EN & DE).
- **Consistent Persona per Run:**
  - First name, last name, username, and email `+tag` match.
  - Password and confirm-password fields receive the exact same strong password.
  - Locale-aware generators (`de-DE`, `en-US`, `en-GB`, `fr-FR`, etc.): street, house number, postal code, city, phone, company, date of birth.
- **Triggers:**
  - Toolbar click or keyboard shortcut (`Alt+Shift+F`)
  - Context menu: *"Fill Form with PostPug"* / *"Insert PostPug Email Only"*
  - Optional *"Fill empty fields only"* mode

### B. PostPug Authentication & Connection
- **Phase 1 (MVP — Zero Friction):** Connect via **Inbox API Key (`ppk_...`)** + Inbox ID + Sandbox Address. Works immediately with Free and Paid PostPug plans.
- **Phase 2 (Account Login / OAuth):** Sign in with PostPug account (JWT) to browse workspaces and switch inboxes from a dropdown without copying keys.
- **Offline / Unauthenticated Fallback:** Works out of the box as a local form filler using RFC 2606 addresses (`@example.org`) with a subtle CTA to connect a free PostPug account — doubling as a Chrome Web Store product-led growth channel.

### C. Mini-Inbox & Live Inspector in Chrome
- **Toolbar Popup:**
  - Primary **"Fill Form"** button + **"Copy New Email"**
  - Last generated persona card (with 1-click copy for email & password)
  - Recent 5 emails from the connected inbox + **"Open in PostPug"** (`https://app.postpug.io`)
- **Chrome Side Panel (Phase 2):**
  - Persistent mini-inbox alongside the app under test, live-updated via SSE (`GET /api/v1/inboxes/{inboxId}/stream`)
  - Filter by last generated `+tag`
  - Extracted **OTP codes** (1-click copy) and **confirmation links** (1-click open)
  - Plain-text and sandboxed HTML preview (`<iframe sandbox>`)

---

## 4. Universal Multi-Browser Architecture (Single Codebase)

Just like Flutter compiles one codebase for multiple platforms, **PostPug Fake Filler** uses **WXT + WebExtensions Manifest V3** so **95%+ of the code is shared** across all major browsers, while browser-specific APIs are isolated behind a thin adapter layer (`src/lib/platform/`).

### Browser Support & Store Distribution Matrix

| Browser | Engine | Target / Build | Store / Distribution | Browser-Specific Handling |
| --- | --- | --- | --- | --- |
| **Google Chrome** *(Primary)* | Chromium (MV3) | `wxt build -b chrome` | Chrome Web Store | Native `chrome.sidePanel` API |
| **Brave** | Chromium (MV3) | Same as Chrome | Chrome Web Store (direct install) | 100% compatible with Chrome build |
| **Microsoft Edge** | Chromium (MV3) | `wxt build -b edge` | Microsoft Edge Add-ons | Dedicated Edge package / manifest metadata |
| **Mozilla Firefox** | Gecko (MV3) | `wxt build -b firefox` | Firefox Add-ons (AMO) | `sidebar_action` adapter + `browser_specific_settings.gecko` |
| **Safari** *(Optional future)* | WebKit | `safari-web-extension-converter` | Mac App Store | Wraps the shared WebExtension bundle if needed later |

### Technical Stack

| Area | Choice | Rationale |
| --- | --- | --- |
| **Standard** | **WebExtensions Manifest V3** | Unified cross-browser standard supported by Chrome, Edge, Brave, and Firefox. |
| **Framework / Build** | **WXT** + **React 19** + **TypeScript** + **Tailwind CSS v4** | Native multi-browser targets (`chrome`, `edge`, `firefox`), unified `browser.*` API polyfill, automatic manifest generation, and `.zip` store packaging. |
| **Data Generator** | Lightweight locale-aware generator | Small bundle (< 300 KB), zero network calls during form fill. |
| **PostPug API Client** | Direct REST & SSE calls to `https://api.postpug.io` (`X-API-Key: ppk_...`) | Uses existing `/api/inboxes/{inboxId}/messages` and `/api/v1/inboxes/{inboxId}/stream` endpoints directly. |
| **Design System** | PostPug Brand Palette (`#FAF8F5` Canvas, `#1C1714` Ink, `#B8732A` Caramel/Amber) | Visual consistency with `postpug.io` and `app.postpug.io`. |
| **Permissions (Privacy First)** | `activeTab`, `scripting`, `storage`, `contextMenus`, `sidePanel` / `sidebar_action`, `notifications` + host permission strictly for `https://api.postpug.io/*` | Avoids invasive `<all_urls>` read access, speeds up store reviews across Chrome, Edge, and Firefox. |
| **CI/CD** | **GitLab CI (`.gitlab-ci.yml`)** + SemVer tags (`v0.1.0`, ...) | Builds and packages separate store-ready `.zip` artifacts for Chrome, Edge, and Firefox from every release tag. |

### Planned Directory Structure (Shared Core + Thin Platform Adapters)

```text
fake-filler-extension/
├── .gitlab-ci.yml
├── AGENTS.md
├── LICENSE
├── README.md
├── docs/
│   └── CONCEPT.md
├── package.json
├── wxt.config.ts                # Multi-browser manifest generator (chrome, edge, firefox)
└── src/
    ├── entrypoints/             # Shared UI & extension entrypoints (95%+ shared)
    │   ├── background.ts        # Service worker / background script (context menus, API/SSE)
    │   ├── content.ts           # DOM form detection & filling
    │   ├── popup/               # Quick popup (fill, last persona, recent emails)
    │   ├── sidepanel/           # Live PostPug mini-inbox (Chrome Side Panel & Firefox Sidebar)
    │   └── options/             # Settings (API key, locale, custom field rules)
    ├── lib/
    │   ├── platform/            # Thin browser-specific adapters (~5% of codebase)
    │   │   ├── panel.ts         # chrome.sidePanel vs Firefox browser.sidebarAction
    │   │   └── storage.ts       # Typed browser.storage.local wrapper
    │   ├── filler/              # Heuristics & locale data generators (EN/DE)
    │   ├── postpug-api.ts       # Sandbox API & SSE client
    │   └── extractors.ts        # OTP & confirmation link parser
    └── assets/                  # PostPug icons (16, 32, 48, 128px)
```

---

## 5. Phased Implementation Roadmap

### Phase 1 — MVP
- [x] Scaffold project with WXT + React 19 + TypeScript + Tailwind CSS v4
- [x] Implement Smart Form Filler engine (EN & DE heuristics, consistent persona, password matching)
- [x] Implement PostPug Inbox API Key (`ppk_...`) connection + automatic `+tag` plus-addressing
- [x] Build Popup UI: Fill Form, Copy Email/Password, recent 5 messages, "Open in PostPug"
- [x] Add keyboard shortcut (`Alt+Shift+F`) and right-click context menu

### Phase 2 — Live Inbox & Power-User Features
- [ ] Build Chrome Side Panel with live SSE stream (`email.received`)
- [ ] Auto-extract OTP codes (1-click copy) and confirmation links (1-click open)
- [ ] Add custom field rules & per-domain profiles (e.g. fixed test passwords per staging host)
- [ ] Add sandboxed HTML preview + Spam/HTML compatibility summary

### Phase 3 — Growth, Multi-Browser & Store Launch
- [ ] Add PostPug Account OAuth login for workspace & inbox switching
- [ ] Package & verify Firefox Manifest V3 build alongside Chrome Web Store release
- [ ] Add product section on `postpug/site` (`postpug.io`) and bilingual guide in `postpug/docs` (`docs.postpug.io`)
