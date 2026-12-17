import { useEffect, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Bug,
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  Lightbulb,
  LogIn,
  LogOut,
  Plus,
  Save,
  Sliders,
  Trash2,
  XCircle,
} from 'lucide-react';
import { resolveUiLanguage, t, type UiLanguageSetting } from '../../lib/i18n';
import {
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  type CustomFieldRule,
  type DomainProfile,
  type FillerLocale,
  type PostPugSettings,
} from '../../lib/platform/storage';
import {
  fetchWorkspaceInboxes,
  loginPostPugAccount,
  testPostPugConnection,
} from '../../lib/postpug-api';
import { getBugReportUrl, getFeatureRequestUrl, getUserManualUrl } from '../../lib/support';

function parseCustomRulesInput(raw: string): CustomFieldRule[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf('=');
      if (idx <= 0) return null;
      return {
        pattern: line.slice(0, idx).trim(),
        value: line.slice(idx + 1).trim(),
      };
    })
    .filter((r): r is CustomFieldRule => r !== null && r.pattern.length > 0);
}

export default function App() {
  const [form, setForm] = useState<PostPugSettings>(DEFAULT_SETTINGS);
  const [savedBanner, setSavedBanner] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [newHost, setNewHost] = useState('');
  const [newFixedPwd, setNewFixedPwd] = useState('');
  const [newTagPrefix, setNewTagPrefix] = useState('');
  const [newRulesText, setNewRulesText] = useState('');

  const lang = resolveUiLanguage(form.uiLanguage);

  const handleAccountSignIn = async () => {
    if (!loginEmail.trim() || !loginPassword) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      const loginRes = await loginPostPugAccount(form.apiBaseUrl, loginEmail, loginPassword);
      const firstWs = loginRes.workspaces[0];
      const inboxes = firstWs
        ? await fetchWorkspaceInboxes(form.apiBaseUrl, loginRes.token, firstWs.id)
        : [];
      const firstInbox = inboxes[0];

      const saved = await saveSettings({
        ...form,
        authMode: 'account',
        authToken: loginRes.token,
        accountEmail: loginRes.email,
        workspaces: loginRes.workspaces,
        workspaceId: firstWs?.id ?? '',
        availableInboxes: inboxes,
        inboxId: firstInbox?.id ?? '',
        sandboxEmail: firstInbox?.sandboxEmail ?? form.sandboxEmail,
      });
      setForm(saved);
      setLoginPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSigningIn(false);
    }
  };

  const handleWorkspaceChange = async (workspaceId: string) => {
    if (!form.authToken) return;
    try {
      const inboxes = await fetchWorkspaceInboxes(form.apiBaseUrl, form.authToken, workspaceId);
      const firstInbox = inboxes[0];
      const saved = await saveSettings({
        ...form,
        workspaceId,
        availableInboxes: inboxes,
        inboxId: firstInbox?.id ?? '',
        sandboxEmail: firstInbox?.sandboxEmail ?? form.sandboxEmail,
      });
      setForm(saved);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to load workspace inboxes');
    }
  };

  const handleInboxSelect = async (inboxId: string) => {
    const selected = form.availableInboxes.find((i) => i.id === inboxId);
    const saved = await saveSettings({
      ...form,
      inboxId,
      sandboxEmail: selected?.sandboxEmail || form.sandboxEmail,
    });
    setForm(saved);
  };

  const handleAccountSignOut = async () => {
    const saved = await saveSettings({
      ...form,
      authMode: 'apiKey',
      authToken: '',
      accountEmail: '',
      workspaceId: '',
      workspaces: [],
      availableInboxes: [],
    });
    setForm(saved);
    setAuthError(null);
  };

  const handleAddProfile = async () => {
    const hostPattern = newHost.trim();
    if (!hostPattern) return;
    const profile: DomainProfile = {
      id: `prof_${Date.now()}`,
      hostPattern,
      fixedPassword: newFixedPwd.trim() || undefined,
      emailTagPrefix: newTagPrefix.trim() || undefined,
      customFieldRules: parseCustomRulesInput(newRulesText),
    };
    const nextProfiles = [...form.domainProfiles, profile];
    const saved = await saveSettings({ ...form, domainProfiles: nextProfiles });
    setForm(saved);
    setNewHost('');
    setNewFixedPwd('');
    setNewTagPrefix('');
    setNewRulesText('');
  };

  const handleRemoveProfile = async (id: string) => {
    const nextProfiles = form.domainProfiles.filter((p) => p.id !== id);
    const saved = await saveSettings({ ...form, domainProfiles: nextProfiles });
    setForm(saved);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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
    const activeLang = resolveUiLanguage(saved.uiLanguage);
    if (res.ok) {
      setTestResult({
        ok: true,
        text: t(activeLang, 'connectionSuccess'),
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
              <h1 className="text-xl font-bold tracking-tight">{t(lang, 'appName')}</h1>
              <p className="text-sm text-pp-ink-muted">{t(lang, 'optionsSubtitle')}</p>
            </div>
          </div>
          <a
            href="https://app.postpug.io"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-pp-accent hover:text-pp-accent-hover shrink-0"
          >
            app.postpug.io
            <ExternalLink className="w-4 h-4" />
          </a>
        </header>

        <form onSubmit={handleSave} className="space-y-6">
          {/* PostPug Sandbox Connection */}
          <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-pp-accent" />
                <h2 className="font-semibold text-base">{t(lang, 'sandboxSectionTitle')}</h2>
              </div>
              <div className="inline-flex rounded-lg border border-pp-border bg-pp-bg p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, authMode: 'apiKey' })}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    form.authMode === 'apiKey'
                      ? 'bg-pp-accent text-white'
                      : 'text-pp-ink-muted hover:text-pp-ink'
                  }`}
                >
                  {t(lang, 'authTabApiKey')}
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, authMode: 'account' })}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    form.authMode === 'account'
                      ? 'bg-pp-accent text-white'
                      : 'text-pp-ink-muted hover:text-pp-ink'
                  }`}
                >
                  {t(lang, 'authTabAccount')}
                </button>
              </div>
            </div>

            {form.authMode === 'account' ? (
              <div className="space-y-3">
                {!form.authToken ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="accountEmail" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                          {t(lang, 'labelAccountEmail')}
                        </label>
                        <input
                          id="accountEmail"
                          type="email"
                          placeholder="you@acme.example"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                        />
                      </div>
                      <div>
                        <label htmlFor="accountPassword" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                          {t(lang, 'labelAccountPassword')}
                        </label>
                        <input
                          id="accountPassword"
                          type="password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAccountSignIn()}
                      disabled={signingIn || !loginEmail.trim() || !loginPassword}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pp-accent hover:bg-pp-accent-hover text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      {signingIn ? t(lang, 'signingIn') : t(lang, 'signInButton')}
                    </button>
                    {authError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {authError}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-pp-accent-soft/70 border border-pp-accent/25 px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-pp-ink">
                        {t(lang, 'signedInAs', { email: form.accountEmail || 'PostPug' })}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleAccountSignOut()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pp-surface border border-pp-border text-pp-ink-secondary hover:bg-pp-bg font-medium cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        {t(lang, 'signOutButton')}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="workspaceSelect" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                          {t(lang, 'labelWorkspace')}
                        </label>
                        <select
                          id="workspaceSelect"
                          value={form.workspaceId}
                          onChange={(e) => void handleWorkspaceChange(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                        >
                          {form.workspaces.map((ws) => (
                            <option key={ws.id} value={ws.id}>
                              {ws.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="inboxSelect" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                          {t(lang, 'labelActiveInbox')}
                        </label>
                        <select
                          id="inboxSelect"
                          value={form.inboxId}
                          onChange={(e) => void handleInboxSelect(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                        >
                          {form.availableInboxes.map((inb) => (
                            <option key={inb.id} value={inb.id}>
                              {inb.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {form.sandboxEmail && (
                      <p className="text-[11px] text-pp-ink-muted font-mono">
                        Sandbox: {form.sandboxEmail}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="text-xs text-pp-ink-muted">
                  {t(lang, 'sandboxSectionHelpPrefix')}{' '}
                  <a href="https://app.postpug.io" target="_blank" rel="noreferrer" className="underline text-pp-accent">
                    app.postpug.io
                  </a>
                  {t(lang, 'sandboxSectionHelpSuffix')}
                </p>

                <div className="space-y-3">
                  <div>
                    <label htmlFor="sandboxEmail" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                      {t(lang, 'labelSandboxEmail')}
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
                      {t(lang, 'helpSandboxEmailPrefix')} <code>+lena-weber-4821</code>
                      {t(lang, 'helpSandboxEmailSuffix')}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="inboxId" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                      {t(lang, 'labelInboxId')}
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
                      {t(lang, 'labelApiKey')} (<code>ppk_...</code>)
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
              </>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTest}
                disabled={
                  testing ||
                  !form.inboxId ||
                  (form.authMode === 'account' ? !form.authToken : !form.apiKey)
                }
                className="px-3.5 py-2 rounded-xl border border-pp-border bg-pp-surface-2 hover:bg-pp-bg text-xs font-semibold text-pp-ink transition cursor-pointer disabled:opacity-50"
              >
                {testing ? t(lang, 'testingConnection') : t(lang, 'testConnection')}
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

          {/* Language & Form Filler Preferences */}
          <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-pp-accent" />
              <h2 className="font-semibold text-base">{t(lang, 'preferencesSectionTitle')}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="uiLanguage" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                  {t(lang, 'labelUiLanguage')}
                </label>
                <select
                  id="uiLanguage"
                  value={form.uiLanguage}
                  onChange={(e) => setForm({ ...form, uiLanguage: e.target.value as UiLanguageSetting })}
                  className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                >
                  <option value="auto">{t(lang, 'uiLanguageAuto')}</option>
                  <option value="en">{t(lang, 'uiLanguageEn')}</option>
                  <option value="de">{t(lang, 'uiLanguageDe')}</option>
                </select>
              </div>

              <div>
                <label htmlFor="locale" className="block text-xs font-semibold text-pp-ink-secondary mb-1">
                  {t(lang, 'labelPersonaLocale')}
                </label>
                <select
                  id="locale"
                  value={form.locale}
                  onChange={(e) => setForm({ ...form, locale: e.target.value as FillerLocale })}
                  className="w-full px-3 py-2 rounded-xl border border-pp-border bg-pp-bg text-sm focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
                >
                  <option value="en-US">{t(lang, 'personaLocaleEn')}</option>
                  <option value="de-DE">{t(lang, 'personaLocaleDe')}</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-pp-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={form.fillEmptyOnly}
                onChange={(e) => setForm({ ...form, fillEmptyOnly: e.target.checked })}
                className="rounded border-pp-border accent-pp-accent w-4 h-4"
              />
              {t(lang, 'labelFillEmptyOnly')}
            </label>
          </section>

          <div className="flex items-center justify-between">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pp-accent hover:bg-pp-accent-hover text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t(lang, 'saveSettings')}
            </button>

            {savedBanner && (
              <span className="text-sm font-medium text-emerald-700">{t(lang, 'settingsSaved')}</span>
            )}
          </div>
        </form>

        {/* Domain Profiles & Custom Field Rules */}
        <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-pp-accent" />
            <h2 className="font-semibold text-base">{t(lang, 'domainProfilesTitle')}</h2>
          </div>
          <p className="text-xs text-pp-ink-muted leading-relaxed">{t(lang, 'domainProfilesDesc')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="profileHost" className="block text-[11px] font-semibold text-pp-ink-secondary mb-1">
                {t(lang, 'labelHostPattern')}
              </label>
              <input
                id="profileHost"
                type="text"
                placeholder="localhost"
                value={newHost}
                onChange={(e) => setNewHost(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-pp-border bg-pp-bg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
              />
            </div>
            <div>
              <label htmlFor="profilePwd" className="block text-[11px] font-semibold text-pp-ink-secondary mb-1">
                {t(lang, 'labelFixedPassword')}
              </label>
              <input
                id="profilePwd"
                type="text"
                placeholder="StagingPass!123"
                value={newFixedPwd}
                onChange={(e) => setNewFixedPwd(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-pp-border bg-pp-bg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
              />
            </div>
            <div>
              <label htmlFor="profilePrefix" className="block text-[11px] font-semibold text-pp-ink-secondary mb-1">
                {t(lang, 'labelTagPrefix')}
              </label>
              <input
                id="profilePrefix"
                type="text"
                placeholder="staging"
                value={newTagPrefix}
                onChange={(e) => setNewTagPrefix(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-pp-border bg-pp-bg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profileRules" className="block text-[11px] font-semibold text-pp-ink-secondary mb-1">
              {t(lang, 'labelCustomRules')}
            </label>
            <textarea
              id="profileRules"
              rows={2}
              placeholder="promo_code=POSTPUG2026"
              value={newRulesText}
              onChange={(e) => setNewRulesText(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-pp-border bg-pp-bg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-pp-accent/40"
            />
          </div>

          <button
            type="button"
            onClick={() => void handleAddProfile()}
            disabled={!newHost.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-pp-border bg-pp-surface-2 hover:bg-pp-bg text-xs font-semibold text-pp-ink transition cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5 text-pp-accent" />
            {t(lang, 'addProfile')}
          </button>

          {form.domainProfiles.length === 0 ? (
            <p className="text-xs text-pp-ink-muted">{t(lang, 'noProfilesYet')}</p>
          ) : (
            <ul className="divide-y divide-pp-border/70 border border-pp-border rounded-xl overflow-hidden">
              {form.domainProfiles.map((profile) => (
                <li
                  key={profile.id}
                  className="px-3.5 py-2.5 bg-pp-bg/60 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono font-semibold text-pp-ink truncate">{profile.hostPattern}</div>
                    <div className="text-[11px] text-pp-ink-muted truncate">
                      {[
                        profile.fixedPassword ? `pwd: ${profile.fixedPassword}` : null,
                        profile.emailTagPrefix ? `tag: +${profile.emailTagPrefix}-*` : null,
                        profile.customFieldRules.length > 0
                          ? `${profile.customFieldRules.length} rule(s)`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Default overrides'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveProfile(profile.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-pp-border bg-pp-surface hover:bg-red-50 hover:text-red-700 text-[11px] text-pp-ink-secondary transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    {t(lang, 'removeProfile')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Feedback & Bug Reports */}
        <section className="rounded-2xl bg-pp-surface border border-pp-border p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <Bug className="w-4 h-4 text-pp-accent" />
            <h2 className="font-semibold text-base">{t(lang, 'feedbackSectionTitle')}</h2>
          </div>
          <p className="text-xs text-pp-ink-muted leading-relaxed">
            {t(lang, 'feedbackSectionDesc')}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={getBugReportUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pp-surface-2 hover:bg-pp-bg border border-pp-border text-xs font-semibold text-pp-ink transition"
            >
              <Bug className="w-3.5 h-3.5 text-pp-accent" />
              {t(lang, 'reportBug')}
              <ExternalLink className="w-3 h-3 text-pp-ink-muted" />
            </a>
            <a
              href={getFeatureRequestUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pp-surface hover:bg-pp-surface-2 border border-pp-border text-xs font-medium text-pp-ink-secondary transition"
            >
              <Lightbulb className="w-3.5 h-3.5 text-pp-accent" />
              {t(lang, 'requestFeature')}
              <ExternalLink className="w-3 h-3 text-pp-ink-muted" />
            </a>
            <a
              href={getUserManualUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pp-surface hover:bg-pp-surface-2 border border-pp-border text-xs font-medium text-pp-ink-secondary transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-pp-accent" />
              {t(lang, 'userManual')}
              <ExternalLink className="w-3 h-3 text-pp-ink-muted" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
