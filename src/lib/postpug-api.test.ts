import { describe, expect, it, vi } from 'vitest';
import {
  buildAuthHeaders,
  fetchRecentMessages,
  fetchWorkspaceInboxes,
  getAppInboxUrl,
  loginPostPugAccount,
  testPostPugConnection,
} from './postpug-api';
import { DEFAULT_SETTINGS, type PostPugSettings } from './platform/storage';

const configuredSettings: PostPugSettings = {
  ...DEFAULT_SETTINGS,
  apiKey: 'ppk_sandbox_test123',
  inboxId: 'inb_staging',
  sandboxEmail: 'staging-a1b2@sandbox.postpug.io',
};

describe('PostPug Sandbox API client', () => {
  it('builds the PostPug app inbox URL', () => {
    expect(getAppInboxUrl('inb_staging')).toBe('https://app.postpug.io/inboxes/inb_staging');
    expect(getAppInboxUrl()).toBe('https://app.postpug.io');
  });

  it('selects Bearer JWT header in account mode and X-API-Key in apiKey mode', () => {
    expect(buildAuthHeaders(configuredSettings)).toEqual({ 'X-API-Key': 'ppk_sandbox_test123' });
    expect(
      buildAuthHeaders({
        ...DEFAULT_SETTINGS,
        authMode: 'account',
        authToken: 'jwt_abc_123',
      }),
    ).toEqual({ Authorization: 'Bearer jwt_abc_123' });
  });

  it('logs into a PostPug account and fetches workspace inboxes', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: 'jwt_test_token',
          user: { email: 'qa@acme.example' },
          workspaces: [{ id: 'ws_1', name: 'Acme QA' }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          inboxes: [
            { id: 'inb_1', name: 'Staging', sandboxEmail: 'staging-1a2b@sandbox.postpug.io' },
          ],
        }),
      });

    const login = await loginPostPugAccount(
      'https://api.postpug.io',
      'qa@acme.example',
      'secret',
      mockFetch as unknown as typeof fetch,
    );
    expect(login.token).toBe('jwt_test_token');
    expect(login.workspaces).toEqual([{ id: 'ws_1', name: 'Acme QA' }]);

    const inboxes = await fetchWorkspaceInboxes(
      'https://api.postpug.io',
      login.token,
      'ws_1',
      mockFetch as unknown as typeof fetch,
    );
    expect(inboxes).toEqual([
      { id: 'inb_1', name: 'Staging', sandboxEmail: 'staging-1a2b@sandbox.postpug.io' },
    ]);
  });

  it('fetches recent messages with X-API-Key header', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        messages: [
          {
            id: 'msg_1',
            inboxId: 'inb_staging',
            from: 'no-reply@acme.example',
            to: ['staging-a1b2+lena-4821@sandbox.postpug.io'],
            subject: 'Confirm your registration',
            receivedAt: '2026-12-17T10:00:00Z',
          },
        ],
      }),
    });

    const messages = await fetchRecentMessages(configuredSettings, { limit: 5 }, mockFetch as unknown as typeof fetch);
    expect(messages).toHaveLength(1);
    expect(messages[0].subject).toBe('Confirm your registration');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.postpug.io/api/inboxes/inb_staging/messages?limit=5',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ 'X-API-Key': 'ppk_sandbox_test123' }),
      }),
    );
  });

  it('returns error details when connection test fails', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    const res = await testPostPugConnection(configuredSettings, mockFetch as unknown as typeof fetch);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('401');
    }
  });
});
