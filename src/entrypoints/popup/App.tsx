import { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  Mail,
  PanelRight,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import { resolveUiLanguage, t, type UiLanguage } from '../../lib/i18n';
import { openLiveInboxPanel } from '../../lib/platform/panel';
import { getBugReportUrl, getUserManualUrl } from '../../lib/support';
import {
  getLastPersona,
  getSettings,
  saveSettings,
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

function formatRelativeTime(isoDate: string, lang: UiLanguage): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 1) return t(lang, 'timeJustNow');
  if (mins < 60) return t(lang, 'timeMinutesAgo', { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t(lang, 'timeHoursAgo', { count: hours });
  return t(lang, 'timeDaysAgo', { count: Math.floor(hours / 24) });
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

  const lang: UiLanguage = resolveUiLanguage(settings?.uiLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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
      const activeLang = resolveUiLanguage(activeSettings.uiLanguage);
      setMessagesError(err instanceof Error ? err.message : t(activeLang, 'failedToLoadMessages'));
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

  const handleSwitchLanguage = async (nextLang: UiLanguage) => {
    const updated = await saveSettings({ uiLanguage: nextLang });
    setSettings(updated);
  };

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
        if (response.filledCount === 1) {
          setStatusMessage(t(lang, 'filledFieldsSingle'));
        } else if (response.filledCount > 1) {
          setStatusMessage(t(lang, 'filledFieldsMultiple', { count: response.filledCount }));
        } else {
          setStatusMessage(t(lang, 'noFillableFields'));
        }
      } else {
        setStatusMessage(response.error);
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : t(lang, 'tabAccessError'));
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
      setStatusMessage(t(lang, 'freshEmailCopied'));
    }
  };

  const openOptions = () => {
    void browser.runtime.openOptionsPage();
  };

  const connected = settings ? isPostPugConfigured(settings) : false;

  return (
    <div className="w-[360px] bg-pp-bg text-pp-ink p-4 space-y-3.5 text-sm">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img src="/icon/32.png" alt="PostPug" className="w-6 h-6 rounded-md shrink-0" />
          <div className="min-w-0">
            <h1 className="font-semibold text-[15px] leading-tight truncate">{t(lang, 'appName')}</h1>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                connected ? 'text-emerald-700' : 'text-pp-ink-muted'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {connected ? t(lang, 'statusSandboxConnected') : t(lang, 'statusLocalMode')}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label={t(lang, 'labelUiLanguage')}
            className="inline-flex rounded-lg border border-pp-border bg-pp-surface p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => void handleSwitchLanguage('en')}
              aria-pressed={lang === 'en'}
              className={`px-1.5 py-0.5 rounded-md transition cursor-pointer ${
                lang === 'en' ? 'bg-pp-accent text-white' : 'text-pp-ink-muted hover:text-pp-ink'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => void handleSwitchLanguage('de')}
              aria-pressed={lang === 'de'}
              className={`px-1.5 py-0.5 rounded-md transition cursor-pointer ${
                lang === 'de' ? 'bg-pp-accent text-white' : 'text-pp-ink-muted hover:text-pp-ink'
              }`}
            >
              DE
            </button>
          </div>
          <button
            type="button"
            onClick={openOptions}
            title={t(lang, 'settingsTitle')}
            className="p-1.5 rounded-lg border border-pp-border bg-pp-surface text-pp-ink-secondary hover:bg-pp-surface-2 transition cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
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
          {busyFill ? t(lang, 'filling') : t(lang, 'fillForm')}
        </button>
        <button
          type="button"
          onClick={handleCopyFreshEmail}
          className="col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl bg-pp-surface hover:bg-pp-surface-2 border border-pp-border text-pp-ink font-medium transition cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5 text-pp-accent" />
          {t(lang, 'newEmail')}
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
              {t(lang, 'lastPersona')} · {persona.fullName}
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
              title={t(lang, 'copyEmail')}
            >
              {copiedField === 'email' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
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
                title={showPassword ? t(lang, 'hidePassword') : t(lang, 'showPassword')}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => copyValue('password', persona.password)}
                className="p-1 rounded hover:bg-pp-surface-2 text-pp-ink-secondary cursor-pointer"
                title={t(lang, 'copyPassword')}
              >
                {copiedField === 'password' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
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
            <span className="text-xs font-semibold">{t(lang, 'sandboxInboxTitle')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void openLiveInboxPanel()}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-pp-accent-soft hover:bg-pp-surface-2 text-[11px] font-semibold text-pp-accent transition cursor-pointer"
              title={t(lang, 'openLiveInbox')}
            >
              <PanelRight className="w-3 h-3" />
              {t(lang, 'openLiveInbox')}
            </button>
            {connected && settings && (
              <button
                type="button"
                onClick={() => void loadMessages(settings)}
                className="p-1 rounded hover:bg-pp-surface-2 text-pp-ink-muted cursor-pointer"
                title={t(lang, 'refreshInbox')}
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
              {t(lang, 'openInPostPug')}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {settings?.authMode === 'account' && settings.availableInboxes.length > 1 && (
          <select
            aria-label={t(lang, 'switchInboxLabel')}
            value={settings.inboxId}
            onChange={(e) => {
              const nextInbox = settings.availableInboxes.find((i) => i.id === e.target.value);
              void saveSettings({
                inboxId: e.target.value,
                sandboxEmail: nextInbox?.sandboxEmail || settings.sandboxEmail,
              }).then((updated) => {
                setSettings(updated);
                void loadMessages(updated);
              });
            }}
            className="w-full px-2.5 py-1.5 rounded-lg border border-pp-border bg-pp-bg text-xs font-medium text-pp-ink focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
          >
            {settings.availableInboxes.map((inb) => (
              <option key={inb.id} value={inb.id}>
                {inb.name}
              </option>
            ))}
          </select>
        )}

        {!connected ? (
          <div className="rounded-lg bg-pp-surface-2/70 p-2.5 space-y-2 text-xs text-pp-ink-secondary">
            <p>
              {t(lang, 'connectPromptPrefix')} <strong>{t(lang, 'connectPromptHighlight')}</strong>{' '}
              {t(lang, 'connectPromptSuffix')}
            </p>
            <button
              type="button"
              onClick={openOptions}
              className="w-full py-1.5 rounded-lg bg-pp-surface border border-pp-border font-medium text-pp-ink hover:bg-pp-bg transition cursor-pointer"
            >
              {t(lang, 'connectButton')}
            </button>
          </div>
        ) : messagesError ? (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-2">
            {messagesError}
          </p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-pp-ink-muted py-2 text-center">
            {loadingMessages ? t(lang, 'loadingMessages') : t(lang, 'noMessagesYet')}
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
                      {msg.subject || t(lang, 'noSubject')}
                    </span>
                    <span className="text-[10px] text-pp-ink-muted shrink-0">
                      {formatRelativeTime(msg.receivedAt, lang)}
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
        <span>{t(lang, 'shortcutHint')}</span>
        <div className="flex items-center gap-3">
          <a
            href={getBugReportUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-pp-accent transition"
          >
            <Bug className="w-3 h-3" />
            {t(lang, 'reportBug')}
          </a>
          <a href={getUserManualUrl()} target="_blank" rel="noreferrer" className="hover:text-pp-ink">
            {t(lang, 'docsLink')}
          </a>
        </div>
      </footer>
    </div>
  );
}
