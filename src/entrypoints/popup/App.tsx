import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Mail,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import {
  getLastPersona,
  getSettings,
  type GeneratedPersona,
  type PostPugSettings,
} from '../../lib/platform/storage';
import {
  fetchRecentMessages,
  getAppInboxUrl,
  isPostPugConfigured,
  type PostPugMessageSummary,
} from '../../lib/postpug-api';
import type { BackgroundRequest, BackgroundResponse } from '../background';

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function App() {
  const [settings, setSettings] = useState<PostPugSettings | null>(null);
  const [persona, setPersona] = useState<GeneratedPersona | null>(null);
  const [messages, setMessages] = useState<PostPugMessageSummary[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyFill, setBusyFill] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadMessages = useCallback(async (activeSettings: PostPugSettings) => {
    if (!isPostPugConfigured(activeSettings)) {
      setMessages([]);
      setMessagesError(null);
      return;
    }
    setLoadingMessages(true);
    setMessagesError(null);
    try {
      const items = await fetchRecentMessages(activeSettings, { limit: 5 });
      setMessages(items);
    } catch (err) {
      setMessagesError(err instanceof Error ? err.message : 'Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([getSettings(), getLastPersona()]).then(([loadedSettings, loadedPersona]) => {
      setSettings(loadedSettings);
      setPersona(loadedPersona);
      void loadMessages(loadedSettings);
    });
  }, [loadMessages]);

  const copyValue = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(key);
    window.setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleFillForm = async () => {
    setBusyFill(true);
    setStatusMessage(null);
    try {
      const response = (await browser.runtime.sendMessage({
        type: 'ACTION_FILL_ACTIVE_TAB',
      } satisfies BackgroundRequest)) as BackgroundResponse;

      if (response.ok) {
        setPersona(response.persona);
        setStatusMessage(
          response.filledCount > 0
            ? `Filled ${response.filledCount} field${response.filledCount === 1 ? '' : 's'}!`
            : 'No fillable form fields found on this tab.',
        );
      } else {
        setStatusMessage(response.error);
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not access active tab.');
    } finally {
      setBusyFill(false);
    }
  };

  const handleCopyFreshEmail = async () => {
    const response = (await browser.runtime.sendMessage({
      type: 'ACTION_GENERATE_EMAIL',
    } satisfies BackgroundRequest)) as BackgroundResponse;

    if (response.ok) {
      setPersona(response.persona);
      await copyValue('email', response.persona.email);
      setStatusMessage('Generated & copied fresh test email.');
    }
  };

  const openOptions = () => {
    void browser.runtime.openOptionsPage();
  };

  const connected = settings ? isPostPugConfigured(settings) : false;

  return (
    <div className="w-[360px] bg-pp-bg text-pp-ink p-4 space-y-3.5 text-sm">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/icon/32.png" alt="PostPug" className="w-6 h-6 rounded-md" />
          <div>
            <h1 className="font-semibold text-[15px] leading-tight">PostPug Fake Filler</h1>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                connected ? 'text-emerald-700' : 'text-pp-ink-muted'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {connected ? 'Sandbox connected' : 'Local filler mode'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={openOptions}
          title="Settings"
          className="p-1.5 rounded-lg border border-pp-border bg-pp-surface text-pp-ink-secondary hover:bg-pp-surface-2 transition cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {/* Primary Actions */}
      <div className="grid grid-cols-5 gap-2">
        <button
          type="button"
          onClick={handleFillForm}
          disabled={busyFill}
          className="col-span-3 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-pp-accent hover:bg-pp-accent-hover text-white font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {busyFill ? 'Filling…' : 'Fill Form'}
        </button>
        <button
          type="button"
          onClick={handleCopyFreshEmail}
          className="col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-pp-surface hover:bg-pp-surface-2 border border-pp-border text-pp-ink font-medium transition cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5 text-pp-accent" />
          New Email
        </button>
      </div>

      {statusMessage && (
        <div className="px-3 py-2 rounded-lg bg-pp-accent-soft border border-pp-accent/20 text-xs text-pp-ink-secondary">
          {statusMessage}
        </div>
      )}

      {/* Last Generated Persona */}
      {persona && (
        <section className="rounded-xl bg-pp-surface border border-pp-border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-pp-ink-muted">
              Last Persona · {persona.fullName}
            </span>
            <span className="text-[11px] text-pp-ink-muted">{persona.locale}</span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-pp-bg rounded-lg px-2.5 py-1.5 border border-pp-border/70">
            <span className="font-mono text-xs truncate text-pp-ink" title={persona.email}>
              {persona.email}
            </span>
            <button
              type="button"
              onClick={() => copyValue('email', persona.email)}
              className="shrink-0 p-1 rounded hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
              title="Copy email"
            >
              {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-pp-bg rounded-lg px-2.5 py-1.5 border border-pp-border/70">
            <span className="font-mono text-xs truncate text-pp-ink-secondary">
              {showPassword ? persona.password : '••••••••••••••'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="p-1 rounded hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => copyValue('password', persona.password)}
                className="p-1 rounded hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
                title="Copy password"
              >
                {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Recent PostPug Inbox Messages */}
      <section className="rounded-xl bg-pp-surface border border-pp-border p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Inbox className="w-3.5 h-3.5 text-pp-accent" />
            <span className="text-xs font-semibold">PostPug Sandbox Inbox</span>
          </div>
          <div className="flex items-center gap-2">
            {connected && settings && (
              <button
                type="button"
                onClick={() => void loadMessages(settings)}
                className="p-1 rounded hover:bg-pp-surface-2 text-pp-ink-muted cursor-pointer"
                title="Refresh inbox"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
              </button>
            )}
            <a
              href={getAppInboxUrl(settings?.inboxId)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-pp-accent hover:text-pp-accent-hover"
            >
              Open
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {!connected ? (
          <div className="rounded-lg bg-pp-surface-2/70 p-2.5 space-y-2 text-xs text-pp-ink-secondary">
            <p>
              Connect your free <strong>PostPug Sandbox Inbox</strong> so triggered signup &amp; verification emails land right here.
            </p>
            <button
              type="button"
              onClick={openOptions}
              className="w-full py-1.5 rounded-lg bg-pp-surface border border-pp-border font-medium text-pp-ink hover:bg-pp-bg transition cursor-pointer"
            >
              Connect PostPug Inbox
            </button>
          </div>
        ) : messagesError ? (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-2">
            {messagesError}
          </p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-pp-ink-muted py-2 text-center">
            {loadingMessages ? 'Loading messages…' : 'No emails captured yet. Fill a form to test!'}
          </p>
        ) : (
          <ul className="divide-y divide-pp-border/70">
            {messages.map((msg) => (
              <li key={msg.id} className="py-2 first:pt-0 last:pb-0">
                <a
                  href={getAppInboxUrl(settings?.inboxId)}
                  target="_blank"
                  rel="noreferrer"
                  className="block group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-xs text-pp-ink group-hover:text-pp-accent truncate">
                      {msg.subject || '(No subject)'}
                    </span>
                    <span className="text-[10px] text-pp-ink-muted shrink-0">
                      {formatRelativeTime(msg.receivedAt)}
                    </span>
                  </div>
                  <div className="text-[11px] text-pp-ink-muted truncate">
                    {msg.from} → {msg.to?.[0] ?? ''}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="flex items-center justify-between text-[11px] text-pp-ink-muted pt-0.5">
        <span>Shortcut: Alt+Shift+F</span>
        <a href="https://docs.postpug.io" target="_blank" rel="noreferrer" className="hover:text-pp-ink">
          Docs
        </a>
      </footer>
    </div>
  );
}
