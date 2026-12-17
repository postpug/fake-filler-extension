# User Manual — PostPug Fake Filler

This guide walks you through installing **PostPug Fake Filler**, connecting your free **PostPug Sandbox Inbox**, and testing registration & checkout forms in seconds.

---

## 1. Installation

Download the latest release `.zip` for your browser from **[GitHub Releases](https://github.com/postpug/fake-filler-extension/releases/latest)**:

### Google Chrome / Brave / Arc
1. Download `postpug-fake-filler-<version>-chrome.zip` and extract it to a folder.
2. Open `chrome://extensions` (or `brave://extensions`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder.
5. Pin **PostPug Fake Filler** to your toolbar for 1-click access.

### Microsoft Edge
1. Download `postpug-fake-filler-<version>-edge.zip` and extract it.
2. Open `edge://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder.

### Mozilla Firefox (MV3)
1. Download `postpug-fake-filler-<version>-firefox.zip` and extract it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select `manifest.json` inside the extracted folder.

---

## 2. Connecting Your PostPug Sandbox Inbox

You can use PostPug Fake Filler **without an account** (local filler mode with RFC 2606 `@example.org` addresses), or connect any **Free or Paid PostPug Sandbox Inbox** to capture every triggered email:

1. Sign in to [app.postpug.io](https://app.postpug.io) and open (or create) a **Sandbox Inbox**.
2. Copy three values from the inbox settings:
   - **Dedicated Sandbox Email Address** (e.g. `staging-a1b2@sandbox.postpug.io`)
   - **Inbox ID** (e.g. `inb_staging`)
   - **Inbox API Key** (`ppk_...`)
3. Open **PostPug Fake Filler → Settings** (gear icon in the popup).
4. Paste the three values, click **Test Connection** to verify, and click **Save Settings**.

> **Privacy Note:** Your API key is stored exclusively in `browser.storage.local` on your device and is sent only to `https://api.postpug.io`.

---

## 3. How Plus-Addressing Works

Every time you fill a form, PostPug Fake Filler generates a consistent persona (e.g. *Lena Weber*) and appends a unique `+tag` to your dedicated sandbox email:

```text
staging-a1b2+lena-weber-4821@sandbox.postpug.io
```

- Works on **`localhost`**, **staging**, and **live test environments** without changing SMTP settings.
- Guarantees a fresh email on every run (no *"email already registered"* errors).
- All tagged emails route into the same PostPug Sandbox Inbox, and the latest 5 messages appear directly inside the extension popup.

---

## 4. Filling Forms & Shortcuts

| Action | How to Trigger |
| --- | --- |
| **Fill entire form** | Click the toolbar icon → **Fill Form**, press **`Alt+Shift+F`**, or right-click → **Fill Form with PostPug** |
| **Insert email only** | Right-click inside an input → **Insert PostPug Email Only** |
| **Copy fresh email** | Click **New Email** in the popup |
| **Copy last password / email** | Use the **Last Persona** card in the popup (includes show/hide password toggle) |
| **Preserve pre-filled fields** | Enable **Only fill empty fields** in Settings |

---

## 5. Language Settings (English & German)

- **Automatic Detection:** On installation, PostPug Fake Filler detects your browser's UI language without requiring extra permissions. German browsers (`de`, `de-DE`, `de-AT`, `de-CH`) start in **German**; all other locales default to **English**.
- **Manual Switch:** Click **`EN | DE`** in the top-right corner of the popup or choose **Auto / English / Deutsch** in Settings. Right-click context menus update automatically.
- **Persona Data Locale:** Independently choose `English (en-US)` or `Deutsch (de-DE)` for generated names, street addresses, postal codes, and phone numbers.

---

## 6. Troubleshooting & Reporting Bugs

- **A form field wasn't filled or was misclassified?** Click **Report a Bug** in the popup footer (or open the [Bug Report Form](https://github.com/postpug/fake-filler-extension/issues/new?template=bug_report.yml)) — your extension version is attached automatically. Including the sanitized `<input>` and `<label>` HTML helps us add a heuristic quickly.
- **Connection test fails with 401?** Double-check that your `ppk_...` Inbox API Key matches the selected Inbox ID in [app.postpug.io](https://app.postpug.io).
- **No GitHub account?** Reach us via [postpug.io/contact/](https://postpug.io/contact/).
