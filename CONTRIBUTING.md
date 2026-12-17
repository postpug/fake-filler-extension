# Contributing to PostPug Fake Filler

Thank you for your interest in contributing to **PostPug Fake Filler**! This is an open-source project and we warmly welcome contributions from the community — whether it's a **bug fix**, a **new form-field heuristic or locale**, a **new feature**, improved **documentation**, or support for an **additional browser**.

---

## How to Contribute (Fork & Pull Request Workflow)

1. **Discuss larger changes first (optional but recommended):**
   For new features, new browser targets, or architectural changes, open a [Feature Request](https://github.com/postpug/fake-filler-extension/issues/new?template=feature_request.yml) first so we can align on the approach before you invest time.
2. **Fork the repository** on GitHub (`postpug/fake-filler-extension`) and clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/fake-filler-extension.git
   cd fake-filler-extension
   npm install
   ```
3. **Create a descriptive branch** from `main`:
   ```bash
   git checkout -b feat/my-feature   # or fix/my-bugfix, docs/my-doc-update
   ```
4. **Make your changes** cleanly and keep pull requests focused on a single topic.
5. **Verify locally before pushing:**
   ```bash
   npm run compile
   npm test
   npm run build
   ```
   For UI, form-filling, or browser-behavior changes, also run the Playwright E2E suite:
   ```bash
   npx playwright install chromium firefox
   npm run test:e2e
   ```
6. **Commit and push** to your fork using clear commit messages (Conventional Commits style preferred, e.g. `feat:`, `fix:`, `docs:`, `test:`):
   ```bash
   git push -u origin feat/my-feature
   ```
7. **Open a Pull Request** targeting `main` on `postpug/fake-filler-extension` and fill out the PR checklist.
8. **Review & Merge:** Maintainers will review your PR for code quality, security, privacy, and alignment with the project roadmap, provide feedback if needed, and merge once approved.

---

## Requirements & Standards

To keep PostPug Fake Filler fast, trustworthy, and maintainable across browsers, please follow these rules:

- **Privacy First (Strict):**
  - Keep Manifest V3 permissions minimal. Do **not** add broad `<all_urls>` host permissions or background scraping.
  - Never add analytics, tracking, telemetry, or hardcoded API keys/secrets.
  - Use RFC 2606 example domains (`acme.example`, `example.org`) in tests and docs.
- **Cross-Browser Compatibility:**
  - Use WXT's cross-browser `browser.*` API instead of Chrome-only `chrome.*` calls wherever possible.
  - Isolate any browser-specific adapters inside `src/lib/platform/` so Chrome, Brave, Edge, Firefox (and any newly added browser) share the same core logic.
- **Multi-Language UI (`en` + `de`):**
  - Whenever adding or modifying UI strings, update both English and German dictionaries in `src/lib/i18n/index.ts`.
- **Tests Required for Logic & Bug Fixes:**
  - Add or update Vitest unit tests (`src/**/*.test.ts`) for form-filling heuristics, persona generators, i18n, and API helpers.
- **Design Consistency:**
  - Follow the PostPug color palette defined in `src/assets/tailwind.css` (`#FAF8F5` canvas, `#1C1714` ink, `#B8732A` caramel/amber accent).

---

## License

By contributing to `postpug/fake-filler-extension`, you agree that your contributions will be licensed under the repository's [MIT License](LICENSE).
