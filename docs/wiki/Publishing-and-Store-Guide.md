# Publishing & Browser Store Guide

This guide explains how to become a verified browser extension publisher and publish **PostPug Fake Filler** to the **Google Chrome Web Store** (also covering Brave, Arc, and other Chromium browsers), **Mozilla Firefox Add-ons (AMO)**, and **Microsoft Edge Add-ons**.

---

## 1. Browser Stores at a Glance

| Store | Browsers Covered | Developer Portal | Registration Fee | Account Type | Source Code Upload | Typical Review Time |
| --- | --- | --- | --- | --- | --- | --- |
| **Chrome Web Store** | Google Chrome, Brave, Arc, Vivaldi, Opera | [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) | **USD $5** (one-time) | Google Account + 2FA | Not required | 1–3 business days |
| **Firefox Add-ons (AMO)** | Mozilla Firefox (Desktop & Android) | [AMO Developer Hub](https://addons.mozilla.org/developers/) | **Free ($0)** | Mozilla Account + 2FA | **Required** (bundled/minified JS/TS) | Few hours – 5 business days |
| **Microsoft Edge Add-ons** | Microsoft Edge | [Microsoft Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/) | **Free ($0)** | Microsoft Account / Entra ID | Not required | 2–7 business days |

> **Note on "Play Store" vs. Chrome Web Store:** Browser extensions for Google Chrome are **not** published through the Google Play Console (which is for Android apps), but through the dedicated **[Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)**.

---

## 2. End-to-End Publishing Flow

```mermaid
flowchart LR
    A["Bump Version & Tag (vX.Y.Z)"] --> B["Verify: compile, test, build, test:e2e"]
    B --> C["Package ZIPs: npm run zip"]
    C --> D["Chrome Web Store<br/>(*-chrome.zip)"]
    C --> E["Firefox AMO<br/>(*-firefox.zip + *-sources.zip)"]
    C --> F["Microsoft Edge Add-ons<br/>(*-edge.zip)"]
    D --> G["Automated + Human Review"]
    E --> G
    F --> G
    G --> H["Published & Auto-Updated to Users"]
```

---

## 3. Common Prerequisites (Before Submitting to Any Store)

Complete these steps once before your first store submission:

### A. Build & Verify Store Packages
```bash
npm install
npm run compile
npm test
npm run build
npm run test:e2e
npm run zip
```

This creates store-ready archives in `.output/`:
- `postpug-fake-filler-<version>-chrome.zip` (Chrome Web Store)
- `postpug-fake-filler-<version>-firefox.zip` + `postpug-fake-filler-<version>-sources.zip` (Firefox AMO)
- `postpug-fake-filler-<version>-edge.zip` (Microsoft Edge Add-ons)

### B. Legal, Support & Listing Assets
Prepare the following URLs and graphics once and reuse them across all three stores:
- **Privacy Policy URL:** `https://postpug.io/privacy/` *(required by all stores when permissions or external APIs are used)*
- **Homepage URL:** `https://postpug.io`
- **Support / Bug Report URL:** `https://github.com/postpug/fake-filler-extension/issues`
- **Icons:** `128×128 px` PNG (Chrome & Firefox) and `300×300 px` PNG (Edge Partner Center)
- **Screenshots:** 2–5 clean screenshots at `1280×800 px` (PNG or JPEG, no alpha channel for Chrome Web Store) showing:
  1. Smart form filling on a registration page (`Alt+Shift+F`)
  2. Popup with generated `+tag` persona and captured emails
  3. Live Inbox Side Panel / Sidebar with OTP & confirmation link extraction
  4. Options page (PostPug Sandbox connection & custom field rules)
- **Promotional Tiles (Optional / Recommended):**
  - Small promo tile: `440×280 px` (Chrome & Edge)
  - Marquee promo tile: `1400×560 px` (Chrome)

### C. Permission Justifications (Ready to Copy into Store Forms)
All stores ask why each manifest permission is needed. **PostPug Fake Filler** uses minimal permissions:

| Permission | Justification |
| --- | --- |
| `activeTab` | Grants temporary access to the currently active tab **only** when the user explicitly clicks *Fill Form*, uses the `Alt+Shift+F` shortcut, or triggers the context menu. |
| `scripting` | Injects the on-demand form-filler script (`filler.js`) into the active tab only upon user action (avoids broad `<all_urls>` content scripts). |
| `storage` | Stores local user preferences (UI language, persona locale, custom field rules, domain profiles, and optional PostPug Sandbox API key) in `browser.storage.local`. |
| `contextMenus` | Adds right-click context menu items to fill the current form or a single focused input field. |
| `notifications` | Displays desktop notifications when a new test email arrives in the connected PostPug Sandbox Inbox. |
| `sidePanel` *(Chrome/Edge)* | Opens the Live PostPug Sandbox Inbox in the browser's native side panel. |
| `https://api.postpug.io/*` | Connects directly to the PostPug API to fetch sandbox inbox messages and stream live `email.received` events when the user configures a PostPug API key. |

---

## 4. Google Chrome Web Store (Chrome, Brave, Arc)

Publishing to the Chrome Web Store automatically makes the extension installable in **Google Chrome**, **Brave**, **Arc**, **Vivaldi**, and other Chromium-based browsers.

### Step 1: Create a Publisher Account
1. Go to the **[Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)**.
2. Sign in with a Google Account (for organizations, use a dedicated company/team Google Account or configure a **Group Publisher** via Google Groups so multiple team members can manage releases).
3. Enable **2-Step Verification (2FA)** on the Google Account (mandatory).
4. Pay the **one-time USD $5 registration fee** via credit or debit card.
5. Open the **Account** tab in the dashboard:
   - Add and verify a **Publisher Contact Email** (publicly visible on the store listing).
   - **EU Digital Services Act (DSA) Compliance (Important for EU/Germany):** Declare whether you are a **Trader** (commercial/business publisher) or **Non-Trader** (hobbyist/individual). Commercial publishers in the EU must select **Trader** and provide a verified business address, phone number, and email address (displayed publicly on the store listing in the EU).
6. Official reference: [Register as a Chrome Web Store developer](https://developer.chrome.com/docs/webstore/register).

### Step 2: Upload & Configure the Extension
1. Click **Items → + New Item** and upload `.output/postpug-fake-filler-<version>-chrome.zip`.
2. **Store Listing tab:**
   - Language: English (plus optional German localized listing).
   - Category: **Developer Tools** (or **Workflow & Planning**).
   - Upload the `128×128 px` icon, `1280×800 px` screenshots, and optional `440×280 px` promo tile.
3. **Privacy Practices tab:**
   - **Single Purpose Description:** *"Fills web forms with generated test persona data and previews verification emails received in a user-configured PostPug Sandbox Inbox."*
   - Enter the permission justifications from [Section 3C](#c-permission-justifications-ready-to-copy-into-store-forms).
   - **Remote Code:** Select **No, I am not using remote code** (all JS/CSS is bundled inside the extension package).
   - **Data Usage:** Declare that no personal user data is sold or used for advertising; only optional user-configured requests are sent to `https://api.postpug.io`.
   - Enter the Privacy Policy URL (`https://postpug.io/privacy/`).
4. **Distribution tab:**
   - Visibility: **Public** (or **Unlisted** for private beta testing first).
   - Pricing: **Free**.
   - Regions: **All regions**.
5. Click **Submit for Review**.

### Step 3: Review & Ongoing Updates
- Initial review usually takes **1–3 business days** (occasionally up to 5–7 days for a brand-new publisher account).
- Subsequent updates are uploaded via **Package → Upload new package** with an incremented `version` in `package.json`.
- **CI/CD Automation:** Create OAuth2 credentials in [Google Cloud Console](https://console.cloud.google.com/) with the **Chrome Web Store API** enabled (`CHROME_CLIENT_ID`, `CHROME_CLIENT_SECRET`, `CHROME_REFRESH_TOKEN`, `CHROME_EXTENSION_ID`) to automate uploads in `.gitlab-ci.yml`.

---

## 5. Mozilla Firefox Add-ons (AMO)

### Step 1: Create a Publisher Account
1. Create or sign in with a free **Mozilla Account** at [accounts.firefox.com](https://accounts.firefox.com/) and enable **2FA** (mandatory for developers).
2. Open the **[Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/)**.
3. Accept the **Mozilla Add-on Distribution Agreement**.
4. Registration is completely **free ($0)**.
5. Official reference: [Submitting an add-on (Firefox Extension Workshop)](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/).

### Step 2: Verify Firefox-Specific Manifest Requirements
`wxt.config.ts` already configures the required Firefox MV3 fields:
- `browser_specific_settings.gecko.id`: `fake-filler@postpug.io`
- `browser_specific_settings.gecko.strict_min_version`: `128.0`
- `browser_specific_settings.gecko.data_collection_permissions`: `{ required: ["none"] }`
- `sidebar_action` instead of `side_panel`

Before submitting, confirm Mozilla's official linter reports zero errors:
```bash
npm run build:firefox
npx addons-linter .output/firefox-mv3
```

### Step 3: Upload Package & Source Code (Important!)
1. Go to **[Submit a New Add-on](https://addons.mozilla.org/developers/addon/submit/distribution)**.
2. Choose **On this site** (publicly listed on `addons.mozilla.org` with automatic signing and updates).
3. Upload `.output/postpug-fake-filler-<version>-firefox.zip`. AMO immediately runs automated validation.
4. **Source Code Submission (Mandatory for Bundled/Minified Extensions):**
   - Because PostPug Fake Filler is built with **TypeScript, React, Tailwind CSS, and WXT/Vite**, the compiled bundle is minified/transpiled.
   - When AMO asks *"Do you need to submit source code?"*, select **Yes**.
   - Upload the `.output/postpug-fake-filler-<version>-sources.zip` archive generated by `npm run zip:firefox`.
   - Provide concise **Reviewer Build Notes**, for example:
     ```text
     Build environment: Node.js 22 LTS (Linux/macOS)
     Steps to reproduce:
     1. npm ci
     2. npm run build:firefox
     Output directory: .output/firefox-mv3/
     Testing without credentials: Leave the PostPug API key empty in Options — the extension works fully offline using RFC 2606 @example.org test personas.
     ```
5. Complete the listing details (Name, Summary, Description, Category: *Web Development*, License: *MIT*, Homepage, Support Email/URL, Privacy Policy, Screenshots).
6. Submit for review.

### Step 4: Review & Automation
- Automated signing can approve simple updates within minutes to hours; versions requiring human source-code review typically take **1–5 business days**.
- **CI/CD Automation:** Generate **AMO API Credentials** (JWT Issuer & JWT Secret) at [addons.mozilla.org/developers/addon/api/key/](https://addons.mozilla.org/developers/addon/api/key/) for automated submission via `web-ext sign` or `wxt submit`.

---

## 6. Microsoft Edge Add-ons

Microsoft Edge can install extensions from the Chrome Web Store, but publishing natively on **Microsoft Edge Add-ons** provides better discoverability for Edge users and enterprise environments.

### Step 1: Create a Publisher Account
1. Go to **[Microsoft Partner Center — Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/)**.
2. Sign in with a Microsoft Account (MSA) or Microsoft Entra ID.
3. Enroll in the **Microsoft Edge Program** (Individual or Company account).
4. Registration is **free ($0)**.
5. Official reference: [Register as a Microsoft Edge extension developer](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/create-dev-account).

### Step 2: Submit the Extension
1. In Partner Center, open **Microsoft Edge → Overview → Create new extension**.
2. Upload `.output/postpug-fake-filler-<version>-edge.zip`.
3. **Properties:** Select Category (*Developer Tools*), enter Privacy Policy URL (`https://postpug.io/privacy/`), and confirm the extension is free.
4. **Store Listings:** Add English (and optionally German) title, short description, full description, `300×300 px` store logo, `1280×800 px` screenshots, and optional `440×280 px` promo tile.
5. **Availability & Notes for Certification:**
   - Choose public visibility and target markets.
   - Add **Notes for Certification** explaining that the form filler works out of the box without an account (using `@example.org`), and that optional PostPug Sandbox Inbox features can be tested with any free `ppk_...` Inbox API Key from `https://app.postpug.io`.
6. Click **Publish** to enter certification review (typically **2–7 business days**).

### Step 3: Automation
- Generate **Microsoft Edge Add-ons Publish API v1.1** credentials in Partner Center (**Publish API** tab: Product ID, Client ID, API Key) to automate future releases from `.gitlab-ci.yml`.

---

## 7. Common Rejection Reasons & How to Avoid Them

| Pitfall | Store(s) Affected | How PostPug Fake Filler Prevents It |
| --- | --- | --- |
| Broad `<all_urls>` host permissions | Chrome, Edge, Firefox | Uses WXT's unlisted script (`filler.ts`) + `activeTab` + `scripting`; `host_permissions` is strictly `["https://api.postpug.io/*"]`. |
| Missing source code archive or unbuildable instructions | Firefox AMO | `npm run zip:firefox` generates `*-sources.zip`; include exact Node.js version + `npm ci && npm run build:firefox`. |
| Missing or generic Privacy Policy | Chrome, Edge, Firefox | Link directly to `https://postpug.io/privacy/` and clearly document local storage + optional `api.postpug.io` calls. |
| Reviewer cannot test extension behind a login wall | Chrome, Edge, Firefox | Mention in reviewer notes that form filling works immediately without login (`@example.org` fallback). |
| Missing EU DSA Trader information | Chrome Web Store | Complete the **Account → Trader status** verification in the Chrome Web Store Developer Dashboard before publishing in the EU. |
| Remote-hosted JavaScript or `eval()` | Chrome, Edge, Firefox | Zero remote code; all assets are bundled at build time and untrusted email HTML is rendered inside a strict `<iframe sandbox="">`. |
