import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Github,
  LifeBuoy,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { useApp } from '../context/AppContext';
import { ThemeModeSwitch } from './ThemeModeSwitch';

const SUPPORT_EMAIL = 'nadesh.rajvardhan@gmail.com';

export function LoginGate({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const {
    signIn,
    signInWithGithubAccount,
    signUpWithEmailAccount,
    signInWithEmailAccount,
    sendPasswordResetLink,
    showToast,
    toast,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const isDomainAuthError = Boolean(
    errorMsg && errorMsg.toLowerCase().includes('authorized domains')
  );
  const isProviderDisabledError = Boolean(
    errorMsg && errorMsg.toLowerCase().includes('not enabled yet in firebase authentication')
  );
  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
  const firebaseAuthProvidersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      showToast(`Copied ${SUPPORT_EMAIL}`, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Email: ${SUPPORT_EMAIL}`, 'info');
    }
  };

  const handleCopyDomain = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedDomain(true);
      showToast(`Copied ${currentHost}`, 'success');
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      showToast(`Domain: ${currentHost}`, 'info');
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const err = await signIn();
      if (err) setErrorMsg(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGithub = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const err = await signInWithGithubAccount();
      if (err) setErrorMsg(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (tab === 'signup' && !fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }
    if (tab === 'signup' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const err =
        tab === 'signup'
          ? await signUpWithEmailAccount(fullName.trim(), email.trim(), password)
          : await signInWithEmailAccount(email.trim(), password);
      if (err) setErrorMsg(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address first to receive a password reset link.');
      return;
    }
    setSubmitting(true);
    try {
      const err = await sendPasswordResetLink(email.trim());
      if (err) {
        setErrorMsg(err);
      } else {
        setInfoMsg(`Password reset email sent to ${email.trim()}. Check your inbox.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white">
      {/* Minimal Auth Header */}
      <header className="h-16 px-4 sm:px-8 border-b border-neutral-200 dark:border-neutral-800 bg-[#991B1B] dark:bg-[#7F0D18] text-white flex items-center justify-between">
        <div className="font-display text-xl font-bold tracking-tight inline-flex items-baseline gap-0.5">
          <span>tech</span>
          <span className="text-xs font-mono font-semibold text-white/75">.com</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white/90 hover:text-white hover:bg-black/25 border border-white/20 transition-colors"
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            Support
          </button>
          <ThemeModeSwitch variant="header" />
        </div>
      </header>

      {/* Dedicated Unified Sign In & Sign Up Page */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-7 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-crimson-50 dark:bg-crimson-950/60 border border-crimson-200 dark:border-crimson-900/60 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            {/* Sign In / Sign Up Switcher */}
            <div className="inline-flex rounded-lg bg-neutral-100 dark:bg-[#141414] p-1 border border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  tab === 'login'
                    ? 'bg-white dark:bg-[#222] text-black dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  tab === 'signup'
                    ? 'bg-white dark:bg-[#222] text-black dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-black dark:text-white">
              {tab === 'signup' ? 'Create your tech.com account' : 'Sign in to tech.com'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
              {tab === 'signup'
                ? 'Continue with Google, GitHub, or enter your name and email to view your learner status.'
                : 'Sign in with Google, GitHub, or email to open your learner status and courses.'}
            </p>
          </div>

          {/* OAuth Providers: Google & GitHub */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Google
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleGithub}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-900 dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors disabled:opacity-60"
            >
              <Github className="w-4 h-4 shrink-0" />
              GitHub
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-neutral-200 dark:border-neutral-800 w-full" />
            <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 bg-white dark:bg-[#0D0D0D] whitespace-nowrap">
              Or with email
            </span>
            <div className="border-t border-neutral-200 dark:border-neutral-800 w-full" />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-2">
              <p>{errorMsg}</p>
              {isDomainAuthError && currentHost && (
                <div className="pt-2 border-t border-rose-200/80 dark:border-rose-800/80 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white dark:bg-neutral-900 border border-rose-300 dark:border-rose-700 text-[11px] font-mono text-black dark:text-white hover:bg-neutral-50"
                  >
                    {copiedDomain ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    {copiedDomain ? 'Domain Copied' : `Copy: ${currentHost}`}
                  </button>
                  <a
                    href={firebaseAuthSettingsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#991B1B]"
                  >
                    Open Authorized Domains
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
              {isProviderDisabledError && (
                <div className="pt-2 border-t border-rose-200/80 dark:border-rose-800/80 flex flex-wrap items-center gap-2">
                  <a
                    href={firebaseAuthProvidersUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#B91C1C] text-white text-[11px] font-semibold hover:bg-[#991B1B]"
                  >
                    Open Sign-in Providers in Firebase
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
              {infoMsg}
            </div>
          )}

          {/* Email & Password Form with Full Name capture on Sign Up */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Password
                </label>
                {tab === 'login' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'signup' ? 'At least 6 characters' : 'Enter password'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:bg-neutral-800 dark:hover:bg-neutral-200 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : tab === 'signup'
                ? 'Create Account & View Status'
                : 'Sign In'}
            </button>
          </form>

          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Free learner access</span>
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
            >
              Email Support
            </button>
          </div>
        </div>
      </main>

      {/* Email-Only Support Modal */}
      {supportOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSupportOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                Email Support
              </h2>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="p-1 text-neutral-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Need help signing in or updating your account? Support is handled exclusively through email:
            </p>
            <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 font-mono text-sm font-semibold text-[#991B1B] dark:text-[#F87171] break-all">
              {SUPPORT_EMAIL}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Email'}
              </button>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('tech.com Sign-In Support')}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B]"
              >
                <Mail className="w-3.5 h-3.5" />
                Open Mail App
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification on Auth Screen */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg border text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'bg-[#7F1D1D] text-white border-[#DC2626]'
              : toast.type === 'success'
              ? 'bg-[#991B1B] text-white border-[#DC2626]'
              : 'bg-black text-white border-neutral-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
