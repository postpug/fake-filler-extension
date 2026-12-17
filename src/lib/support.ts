const REPO_BASE = 'https://github.com/postpug/fake-filler-extension';
const REPO_ISSUES_BASE = `${REPO_BASE}/issues/new`;

export function getExtensionVersion(): string {
  try {
    const manifest = browser?.runtime?.getManifest?.();
    if (manifest?.version) {
      return manifest.version;
    }
  } catch {
    // Fallback when running outside extension runtime (e.g. unit tests)
  }
  return '1.0.0';
}

export function getBugReportUrl(version = getExtensionVersion()): string {
  const url = new URL(REPO_ISSUES_BASE);
  url.searchParams.set('template', 'bug_report.yml');
  if (version) {
    url.searchParams.set('version', version);
  }
  return url.toString();
}

export function getFeatureRequestUrl(): string {
  const url = new URL(REPO_ISSUES_BASE);
  url.searchParams.set('template', 'feature_request.yml');
  return url.toString();
}

export function getWikiUrl(): string {
  return `${REPO_BASE}/wiki`;
}

export function getUserManualUrl(): string {
  return `${REPO_BASE}/wiki/User-Manual`;
}
