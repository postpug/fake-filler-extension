import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Inbox,
  KeyRound,
  Link2,
  Radio,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { analyzeEmailHealth, extractActionLinks, extractOtpCodes } from '../../lib/extractors';
import { resolveUiLanguage, t, type UiLanguage } from '../../lib/i18n';
import {
  getLastPersona,
  getSettings,
  SETTINGS_STORAGE_KEY,
  type GeneratedPersona,
  type PostPugSettings,
} from '../../lib/platform/storage';
import {
  fetchMessageDetail,
  fetchRecentMessages,
  getAppInboxUrl,
  isPostPugConfigured,
  subscribeInboxStream,
  type PostPugMessageDetail,
  type PostPugMessageSummary,
} from '../../lib/postpug-api';

type StreamState = 'connecting' | 'live' | 'offline';
type FilterMode = 'all' | 'persona';
type PreviewTab = 'html' | 'text';

export default function App() {
  const [settings, setSettings] = useState<PostPugSettings | null>(null);
  const [persona, setPersona] = useState<GeneratedPersona | null>(null);
  const [messages, setMessages] = useState<PostPugMessageSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<PostPugMessageDetail | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamState, setStreamState] = useState<StreamState>('offline');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('html');
  const [copiedOtp, setCopiedOtp] = useState<string | null>(null);

  const lang: UiLanguage = resolveUiLanguage(settings?.uiLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const loadList = useCallback(async (activeSettings: PostPugSettings) => {
    if (!isPostPugConfigured(activeSettings)) {
      setMessages([]);
      setSelectedId(null);
      setDetail(null);
      return;
    }
    setLoadingList(true);
    setError(null);
    try {
      const items = await fetchRecentMessages(activeSettings, { limit: 20 });
      setMessages(items);
      setSelectedId((prev) => prev ?? items[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t(resolveUiLanguage(activeSettings.uiLanguage), 'failedToLoadMessages'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([getSettings(), getLastPersona()]).then(([s, p]) => {
      setSettings(s);
      setPersona(p);
      void loadList(s);
    });

    const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area !== 'local') return;
      if (changes[SETTINGS_STORAGE_KEY]?.newValue) {
        const next = changes[SETTINGS_STORAGE_KEY].newValue as PostPugSettings;
        setSettings(next);
        void loadList(next);
      }
      if (changes.postpug_last_persona?.newValue) {
        setPersona(changes.postpug_last_persona.newValue as GeneratedPersona);
      }
    };
    browser.storage.onChanged.addListener(listener);
    return () => browser.storage.onChanged.removeListener(listener);
  }, [loadList]);

  // Live SSE subscription
  useEffect(() => {
    if (!settings || !isPostPugConfigured(settings)) {
      setStreamState('offline');
      return;
    }
    setStreamState('connecting');
    const unsubscribe = subscribeInboxStream(settings, {
      onOpen: () => setStreamState('live'),
      onEvent: (evt) => {
        if (evt.event === 'email.received') {
          void loadList(settings);
          if (evt.email?.id) {
            setSelectedId(evt.email.id);
          }
        }
      },
      onError: () => setStreamState('offline'),
    });
    return () => unsubscribe();
  }, [settings, loadList]);

  // Load selected email detail
  useEffect(() => {
    if (!settings || !selectedId || !isPostPugConfigured(settings)) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    void fetchMessageDetail(settings, selectedId)
      .then((d) => {
        if (cancelled) return;
        setDetail(d);
        setPreviewTab(d.html ? 'html' : 'text');
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [settings, selectedId]);

  const filteredMessages = useMemo(() => {
    if (filterMode === 'persona' && persona?.email) {
      const target = persona.email.toLowerCase();
      return messages.filter((m) => m.to?.some((addr) => addr.toLowerCase().includes(target)));
    }
    return messages;
  }, [messages, filterMode, persona]);

  const otpCodes = useMemo(() => (detail ? extractOtpCodes(detail.text, detail.html) : []), [detail]);
  const actionLinks = useMemo(() => (detail ? extractActionLinks(detail.text, detail.html) : []), [detail]);
  const health = useMemo(() => (detail ? analyzeEmailHealth(detail) : null), [detail]);

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedOtp(code);
    window.setTimeout(() => setCopiedOtp((prev) => (prev === code ? null : prev)), 1500);
  };

  const connected = settings ? isPostPugConfigured(settings) : false;

  return (
    <div className="min-h-screen bg-pp-bg text-pp-ink flex flex-col text-sm">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 bg-pp-surface border-b border-pp-border px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img src="/icon/32.png" alt="PostPug" className="w-6 h-6 rounded-md shrink-0" />
          <div className="min-w-0">
            <h1 className="font-semibold text-sm leading-tight truncate">{t(lang, 'sidePanelTitle')}</h1>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                streamState === 'live'
                  ? 'text-emerald-700'
                  : streamState === 'connecting'
                    ? 'text-amber-700'
                    : 'text-pp-ink-muted'
              }`}
            >
              <Radio className={`w-3 h-3 ${streamState === 'live' ? 'animate-pulse text-emerald-600' : ''}`} />
              {streamState === 'live'
                ? t(lang, 'sseLive')
                : streamState === 'connecting'
                  ? t(lang, 'sseConnecting')
                  : t(lang, 'sseOffline')}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {connected && settings && (
            <button
              type="button"
              onClick={() => void loadList(settings)}
              title={t(lang, 'refreshInbox')}
              className="p-1.5 rounded-lg border border-pp-border bg-pp-bg hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
            </button>
          )}
          <a
            href={getAppInboxUrl(settings?.inboxId)}
            target="_blank"
            rel="noreferrer"
            title={t(lang, 'openInPostPug')}
            className="p-1.5 rounded-lg border border-pp-border bg-pp-bg hover:bg-pp-surface-2 text-pp-accent"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => void browser.runtime.openOptionsPage()}
            title={t(lang, 'settingsTitle')}
            className="p-1.5 rounded-lg border border-pp-border bg-pp-bg hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {!connected ? (
        <main className="p-4">
          <div className="rounded-xl bg-pp-surface border border-pp-border p-4 space-y-3 text-xs text-pp-ink-secondary">
            <div className="flex items-center gap-2 text-pp-ink font-semibold text-sm">
              <Inbox className="w-4 h-4 text-pp-accent" />
              {t(lang, 'sandboxInboxTitle')}
            </div>
            <p>
              {t(lang, 'connectPromptPrefix')} <strong>{t(lang, 'connectPromptHighlight')}</strong>{' '}
              {t(lang, 'connectPromptSuffix')}
            </p>
            <button
              type="button"
              onClick={() => void browser.runtime.openOptionsPage()}
              className="w-full py-2 rounded-xl bg-pp-accent hover:bg-pp-accent-hover text-white font-semibold cursor-pointer"
            >
              {t(lang, 'connectButton')}
            </button>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col p-3 space-y-3">
          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-pp-border bg-pp-surface p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition ${
                  filterMode === 'all' ? 'bg-pp-accent text-white' : 'text-pp-ink-muted hover:text-pp-ink'
                }`}
              >
                {t(lang, 'filterAll')} ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('persona')}
                disabled={!persona?.email}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition disabled:opacity-40 ${
                  filterMode === 'persona' ? 'bg-pp-accent text-white' : 'text-pp-ink-muted hover:text-pp-ink'
                }`}
              >
                {t(lang, 'filterLastPersona')}
              </button>
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>
          )}

          {/* Message List */}
          <section className="rounded-xl bg-pp-surface border border-pp-border max-h-44 overflow-y-auto divide-y divide-pp-border/70">
            {filteredMessages.length === 0 ? (
              <p className="text-xs text-pp-ink-muted text-center py-5 px-3">
                {loadingList ? t(lang, 'loadingMessages') : t(lang, 'noMessagesYet')}
              </p>
            ) : (
              filteredMessages.map((msg) => {
                const active = msg.id === selectedId;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => setSelectedId(msg.id)}
                    className={`w-full text-left px-3 py-2 transition cursor-pointer ${
                      active ? 'bg-pp-accent-soft/80 border-l-2 border-l-pp-accent' : 'hover:bg-pp-bg'
                    }`}
                  >
                    <div className="font-medium text-xs text-pp-ink truncate">
                      {msg.subject || t(lang, 'noSubject')}
                    </div>
                    <div className="text-[11px] text-pp-ink-muted truncate">
                      {msg.from} → {msg.to?.[0] ?? ''}
                    </div>
                  </button>
                );
              })
            )}
          </section>

          {/* Selected Email Inspector */}
          {loadingDetail ? (
            <div className="rounded-xl bg-pp-surface border border-pp-border p-4 text-xs text-pp-ink-muted text-center">
              {t(lang, 'loadingMessageDetail')}
            </div>
          ) : !detail ? (
            <div className="rounded-xl bg-pp-surface border border-pp-border p-4 text-xs text-pp-ink-muted text-center">
              {t(lang, 'selectMessagePrompt')}
            </div>
          ) : (
            <section className="flex-1 flex flex-col rounded-xl bg-pp-surface border border-pp-border p-3 space-y-3">
              <div>
                <h2 className="font-semibold text-sm text-pp-ink">{detail.subject || t(lang, 'noSubject')}</h2>
                <p className="text-[11px] text-pp-ink-muted truncate">
                  {detail.from} → {detail.to?.join(', ')}
                </p>
              </div>

              {/* Extracted OTP Codes */}
              {otpCodes.length > 0 && (
                <div className="rounded-lg bg-pp-accent-soft border border-pp-accent/25 p-2.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-pp-ink-secondary">
                    <KeyRound className="w-3.5 h-3.5 text-pp-accent" />
                    {t(lang, 'detectedOtp')}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {otpCodes.map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => void copyCode(code)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-pp-surface border border-pp-accent/40 font-mono text-sm font-bold text-pp-ink hover:bg-pp-bg cursor-pointer"
                      >
                        {code}
                        {copiedOtp === code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-pp-accent" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Confirmation / Magic Links */}
              {actionLinks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-pp-ink-muted">
                    <Link2 className="w-3.5 h-3.5 text-pp-accent" />
                    {t(lang, 'detectedLinks')}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {actionLinks.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-pp-accent hover:bg-pp-accent-hover text-white text-xs font-semibold transition"
                      >
                        <span className="truncate">{link.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Spam & HTML Health Summary */}
              {health && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {health.spamScore !== null && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                        health.spamStatus === 'clean'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : health.spamStatus === 'warning'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {health.spamStatus === 'clean'
                        ? t(lang, 'spamClean', { score: health.spamScore.toFixed(1) })
                        : health.spamStatus === 'warning'
                          ? t(lang, 'spamWarning', { score: health.spamScore.toFixed(1) })
                          : t(lang, 'spamDanger', { score: health.spamScore.toFixed(1) })}
                    </span>
                  )}
                  {health.sizeBytes !== null && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                        health.gmailClipped
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-pp-surface-2 text-pp-ink-secondary border border-pp-border'
                      }`}
                    >
                      {health.gmailClipped && <AlertTriangle className="w-3 h-3" />}
                      {health.gmailClipped
                        ? t(lang, 'gmailClipWarning')
                        : t(lang, 'sizeOk', { kb: (health.sizeBytes / 1024).toFixed(1) })}
                    </span>
                  )}
                </div>
              )}

              {/* Preview Tabs + Strictly Sandboxed Iframe */}
              <div className="flex items-center gap-1 border-b border-pp-border pb-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewTab('html')}
                  disabled={!detail.html}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer disabled:opacity-40 ${
                    previewTab === 'html' ? 'bg-pp-surface-2 text-pp-ink' : 'text-pp-ink-muted hover:text-pp-ink'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {t(lang, 'viewHtml')}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('text')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    previewTab === 'text' ? 'bg-pp-surface-2 text-pp-ink' : 'text-pp-ink-muted hover:text-pp-ink'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t(lang, 'viewText')}
                </button>
              </div>

              {previewTab === 'html' && detail.html ? (
                <iframe
                  title="Sandboxed Email Preview"
                  sandbox=""
                  srcDoc={detail.html}
                  className="w-full min-h-[260px] flex-1 rounded-lg border border-pp-border bg-white"
                />
              ) : (
                <pre className="w-full min-h-[200px] flex-1 rounded-lg border border-pp-border bg-pp-bg p-2.5 text-xs font-mono whitespace-pre-wrap break-words overflow-auto">
                  {detail.text || '(No plain text content)'}
                </pre>
              )}
            </section>
          )}
        </main>
      )}
    </div>
  );
}
