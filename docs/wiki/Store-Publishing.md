# Browser Store Publishing (GitLab CI)

Release packaging and browser store submissions are automated via **GitLab CI (`.gitlab-ci.yml`)** on SemVer tags (`vMAJOR.MINOR.PATCH`).

Every tag first runs:
1. `verify:extension` — TypeScript check, Vitest unit tests, and Chrome/Edge/Firefox MV3 builds
2. `e2e:browsers` — Playwright multi-browser E2E tests + Mozilla `addons-linter` (archives screenshots & WebM videos)
3. `package:extension` — Builds store-ready `.zip` archives (`chrome`, `edge`, `firefox`)
4. `publish:*` — Manual-approval store submission jobs per browser store

---

## Required GitLab CI/CD Variables

Configure these as **masked & protected** variables in GitLab (`Settings → CI/CD → Variables`):

### Google Chrome Web Store (`publish:chrome-web-store`)
*(Also covers Brave & Arc users via the Chrome Web Store)*
- `CHROME_EXTENSION_ID` — 32-character Chrome Web Store item ID
- `CHROME_CLIENT_ID` — Google Cloud OAuth2 Client ID
- `CHROME_CLIENT_SECRET` — Google Cloud OAuth2 Client Secret
- `CHROME_REFRESH_TOKEN` — OAuth2 Refresh Token with `https://www.googleapis.com/auth/chromewebstore` scope

### Microsoft Edge Add-ons (`publish:edge-addons`)
- `EDGE_PRODUCT_ID` — Partner Center Product ID
- `EDGE_CLIENT_ID` — Edge Publish API v1.1 Client ID
- `EDGE_API_KEY` — Edge Publish API v1.1 API Key

### Mozilla Firefox Add-ons / AMO (`publish:firefox-amo`)
- `FIREFOX_AMO_JWT_ISSUER` — AMO API Key (JWT issuer) from [addons.mozilla.org/developers/addon/api/key/](https://addons.mozilla.org/developers/addon/api/key/)
- `FIREFOX_AMO_JWT_SECRET` — AMO API Secret (JWT secret)
