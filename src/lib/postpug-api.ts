import type { PostPugSettings } from './platform/storage';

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

interface MessagesResponse {
  messages: PostPugMessageSummary[];
}

export function isPostPugConfigured(settings: PostPugSettings): boolean {
  return Boolean(settings.apiKey && settings.inboxId);
}

export function getAppInboxUrl(inboxId?: string): string {
  if (inboxId) {
    return `https://app.postpug.io/inboxes/${encodeURIComponent(inboxId)}`;
  }
  return 'https://app.postpug.io';
}

export async function fetchRecentMessages(
  settings: PostPugSettings,
  options: { limit?: number; search?: string } = {},
  fetchImpl: typeof fetch = fetch,
): Promise<PostPugMessageSummary[]> {
  if (!isPostPugConfigured(settings)) {
    throw new Error('PostPug Inbox API Key and Inbox ID are required.');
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
      'X-API-Key': settings.apiKey,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`PostPug API error (${response.status})`);
  }

  const data = (await response.json()) as MessagesResponse;
  return Array.isArray(data.messages) ? data.messages : [];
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
