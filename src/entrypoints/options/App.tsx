import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, Save, XCircle } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  type FillerLocale,
  type PostPugSettings,
} from '../../lib/platform/storage';
import { testPostPugConnection } from '../../lib/postpug-api';

export default function App() {
  const [form, setForm] = useState<PostPugSettings>(DEFAULT_SETTINGS);
  const [savedBanner, setSavedBanner] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void getSettings().then(setForm);
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const saved = await saveSettings(form);
    setForm(saved);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const saved = await saveSettings(form);
    setForm(saved);
    const res = await testPostPugConnection(saved);
    setTesting(false);
    if (res.ok) {
      setTestResult({
        ok: true,
        text: 'Connected to PostPug Sandbox API successfully!',
      });
    } else {
      setTestResult({
        ok: false,
        text: res.error,
      });
    }
  };

  return (
    <div className="min-h-screen bg-pp-bg text-pp-ink py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/icon/48.png" alt="PostPug" className="w-10 h-10 rounded-xl shadow-sm" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">PostPug Fake Filler</h1>
              <p className="text-sm text-pp-ink-muted">
                Connect your PostPug Sandbox Inbox &amp; configure form filling defaults.
              </p>
            </div>
          </div>
          <a
            href="https://app.postpug.io"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-pp-accent hover:text-pp-accent-hover"
          >
            app.postpug.io
            <ExternalLink className="w-4 h-4" />
          </a>
        </header>

        <form onSubmit={handleSave} className="space-y-6">
          {/* PostPug Sandbox Connection */}
          <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-pp-accent" />
              <h2 className="font-semibold text-base">PostPug Sandbox Connection</h2>
            </div>
            <p className="text-xs text-pp-ink-muted">
              Copy these values from any Sandbox Inbox in{' '}
              <a href="https://app.postpug.io" target="_blank" rel="noreferrer" className="underline text-pp-accent">
                app.postpug.io
              </a>
              . Stored locally in your browser only.
            </p>

            <div className="space-y-3">
              <div>
                <label htmlFor="sandboxEmail" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                  Dedicated Sandbox Email Address
                </label>
                <input
                  id="sandboxEmail"
                  type="email"
                  placeholder="staging-a1b2@sandbox.postpug.io"
                  value={form.sandboxEmail}
                  onChange={(e) => setForm({ ...form, sandboxEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                />
                <p className="mt-1 text-[11px] text-pp-ink-muted">
                  Each form fill appends a unique plus-tag (e.g. <code>+lena-weber-4821</code>) automatically.
                </p>
              </div>

              <div>
                <label htmlFor="inboxId" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                  Inbox ID
                </label>
                <input
                  id="inboxId"
                  type="text"
                  placeholder="inb_staging"
                  value={form.inboxId}
                  onChange={(e) => setForm({ ...form, inboxId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                />
              </div>

              <div>
                <label htmlFor="apiKey" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                  Inbox API Key (<code>ppk_...</code>)
                </label>
                <input
                  id="apiKey"
                  type="password"
                  placeholder="ppk_sandbox_..."
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing || !form.apiKey || !form.inboxId}
                className="px-3.5 py-2 rounded-xl border border-pp-border bg-pp-surface-2 hover:bg-pp-bg text-xs font-semibold text-pp-ink transition cursor-pointer disabled:opacity-50"
              >
                {testing ? 'Testing…' : 'Test Connection'}
              </button>

              {testResult && (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    testResult.ok ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {testResult.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {testResult.text}
                </span>
              )}
            </div>
          </section>

          {/* Form Filler Preferences */}
          <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-4 shadow-xs">
            <h2 className="font-semibold text-base">Form Filler Preferences</h2>

            <div>
              <label htmlFor="locale" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                Persona Locale
              </label>
              <select
                id="locale"
                value={form.locale}
                onChange={(e) => setForm({ ...form, locale: e.target.value as FillerLocale })}
                className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
              >
                <option value="de-DE">Deutsch (de-DE)</option>
                <option value="en-US">English (en-US)</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-pp-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={form.fillEmptyOnly}
                onChange={(e) => setForm({ ...form, fillEmptyOnly: e.target.checked })}
                className="rounded border-pp-border accent-pp-accent w-4 h-4"
              />
              Only fill empty fields (preserve values you already typed)
            </label>
          </section>

          <div className="flex items-center justify-between">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pp-accent hover:bg-pp-accent-hover text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>

            {savedBanner && (
              <span className="text-sm font-medium text-emerald-700">Settings saved!</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
