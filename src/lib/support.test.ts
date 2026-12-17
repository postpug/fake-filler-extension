import { describe, expect, it } from 'vitest';
import { getBugReportUrl, getFeatureRequestUrl, getUserManualUrl, getWikiUrl } from './support';

describe('support issue form & wiki links', () => {
  it('builds a direct GitHub bug report URL with pre-filled version', () => {
    const url = getBugReportUrl('1.0.0');
    expect(url).toBe(
      'https://github.com/postpug/fake-filler-extension/issues/new?template=bug_report.yml&version=1.0.0',
    );
  });

  it('builds a direct GitHub feature request URL', () => {
    expect(getFeatureRequestUrl()).toBe(
      'https://github.com/postpug/fake-filler-extension/issues/new?template=feature_request.yml',
    );
  });

  it('builds GitHub Wiki and User Manual URLs', () => {
    expect(getWikiUrl()).toBe('https://github.com/postpug/fake-filler-extension/wiki');
    expect(getUserManualUrl()).toBe('https://github.com/postpug/fake-filler-extension/wiki/User-Manual');
  });
});
