import type { InboxSummary, PostPugSettings, WorkspaceSummary } from './platform/storage';

export interface PostPugMessageSummary {
  id: string;
  inboxId: string;
  from: string;
  to: string[];
  subject: string;
  spamScore?: number;
  sizeBytes?: number;
  hasAttachments?: boolean;
  receivedAt: string;
}

export interface PostPugMessageDetail extends PostPugMessageSummary {
  html?: string;
  text?: string;
  raw?: string;
}

export interface PostPugStreamEvent {
  event: string;
  inboxId?: string;
  email?: {
    id: string;
    subject?: string;
    from?: string;
    to?: string[];
    receivedAt?: string;
  };
}

export interface AccountLoginResult {
  token: string;
  email: string;
  workspaces: WorkspaceSummary[];
}

interface MessagesResponse {
  messages: PostPugMessageSummary[];
}

export function buildAuthHeaders(settings: PostPugSettings): Record<string, string> {
  if (settings.authMode === 'account' && settings.authToken) {
    return {
      Authorization: `Bearer ${settings.authToken}`,
    };
  }
  if (settings.apiKey) {
    return {
      'X-API-Key': settings.apiKey,
    };
  }
  return {};
}

export function isPostPugConfigured(settings: PostPugSettings): boolean {
  const hasCreds =
    settings.authMode === 'account' ? Boolean(settings.authToken) : Boolean(settings.apiKey);
  return hasCreds && Boolean(settings.inboxId);
}

export function getAppInboxUrl(inboxId?: string): string {
  if (inboxId) {
    return `https://app.postpug.io/inboxes/${encodeURIComponent(inboxId)}`;
  }
  return 'https://app.postpug.io';
}

export async function loginPostPugAccount(
  apiBaseUrl: string,
  email: string,
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AccountLoginResult> {
  const base = apiBaseUrl.trim().replace(/\/+$/, '') || 'https://api.postpug.io';
  const response = await fetchImpl(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  });

  if (!response.ok) {
    throw new Error(`Sign-in failed (${response.status})`);
  }

  const data = (await response.json()) as {
    token?: string;
    accessToken?: string;
    user?: { email?: string };
    workspaces?: Array<{ id: string; name?: string }>;
  };

  const token = data.token ?? data.accessToken ?? '';
  if (!token) {
    throw new Error('Authentication response did not include an access token.');
  }

  const workspaces: WorkspaceSummary[] = Array.isArray(data.workspaces)
    ? data.workspaces.map((w) => ({ id: w.id, name: w.name || w.id }))
    : [];

  return {
    token,
    email: data.user?.email || email.trim(),
    workspaces,
  };
}

export async function fetchWorkspaceInboxes(
  apiBaseUrl: string,
  authToken: string,
  workspaceId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<InboxSummary[]> {
  const base = apiBaseUrl.trim().replace(/\/+$/, '') || 'https://api.postpug.io';
  const url = `${base}/api/v1/workspaces/${encodeURIComponent(workspaceId)}/inboxes`;
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load inboxes (${response.status})`);
  }

  const data = (await response.json()) as {
    inboxes?: Array<{
      id: string;
      name?: string;
      emailAddress?: string;
      sandboxEmail?: string;
      address?: string;
    }>;
  };

  const raw = Array.isArray(data.inboxes) ? data.inboxes : [];
  return raw.map((inb) => ({
    id: inb.id,
    name: inb.name || inb.id,
    sandboxEmail: inb.sandboxEmail || inb.emailAddress || inb.address || '',
  }));
}

export async function fetchRecentMessages(
  settings: PostPugSettings,
  options: { limit?: number; search?: string } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<PostPugMessageSummary[]> {
  if (!isPostPugConfigured(settings)) {
    throw new Error('PostPug credentials and Inbox ID are required.');
  }

  const limit = options.limit ?? 5;
  const url = new URL(`${settings.apiBaseUrl}/api/inboxes/${encodeURIComponent(settings.inboxId)}/messages`);
  url.searchParams.set('limit', String(limit));
  if (options.search) {
    url.searchParams.set('search', options.search);
  }

  const response = await fetchImpl(url.toString(), {
    method: 'GET',
    headers: {
      ...buildAuthHeaders(settings),
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`PostPug API error (${response.status})`);
  }

  const data = (await response.json()) as MessagesResponse;
  return Array.isArray(data.messages) ? data.messages : [];
}

export async function fetchMessageDetail(
  settings: PostPugSettings,
  messageId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PostPugMessageDetail> {
  if (!isPostPugConfigured(settings)) {
    throw new Error('PostPug credentials and Inbox ID are required.');
  }

  const url = `${settings.apiBaseUrl}/api/inboxes/${encodeURIComponent(settings.inboxId)}/messages/${encodeURIComponent(messageId)}`;
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: {
      ...buildAuthHeaders(settings),
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`PostPug API error (${response.status})`);
  }

  const data = (await response.json()) as PostPugMessageDetail | { message: PostPugMessageDetail };
  return 'message' in data ? data.message : data;
}

export async function testPostPugConnection(
  settings: PostPugSettings,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; messageCount: number } | { ok: false; error: string }> {
  try {
    const messages = await fetchRecentMessages(settings, { limit: 1 }, fetchImpl);
    return { ok: true, messageCount: messages.length };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Connection failed',
    };
  }
}

/**
 * Subscribes to PostPug's real-time SSE endpoint (`GET /api/v1/inboxes/{inboxId}/stream`)
 * using `fetch()` streaming so `X-API-Key` or `Authorization: Bearer <jwt>` can be sent
 * securely in request headers. Returns a cleanup function that aborts the connection.
 */
export function subscribeInboxStream(
  settings: PostPugSettings,
  handlers: {
    onOpen?: () => void;
    onEvent: (event: PostPugStreamEvent) => void;
    onError?: (err: Error) => void;
  },
  fetchImpl: typeof fetch = fetch,
): () => void {
  const controller = new AbortController();

  const run = async () => {
    if (!isPostPugConfigured(settings)) return;

    const url = `${settings.apiBaseUrl}/api/v1/inboxes/${encodeURIComponent(settings.inboxId)}/stream`;
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          ...buildAuthHeaders(settings),
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE stream error (${response.status})`);
      }

      handlers.onOpen?.();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const dataLines = frame
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());

          if (dataLines.length === 0) continue;
          const payload = dataLines.join('\n');
          try {
            const parsed = JSON.parse(payload) as PostPugStreamEvent;
            handlers.onEvent(parsed);
          } catch {
            // Ignore heartbeat or non-JSON keep-alive frames
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      handlers.onError?.(err instanceof Error ? err : new Error('SSE stream disconnected'));
    }
  };

  void run();
  return () => controller.abort();
}
