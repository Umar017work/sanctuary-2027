import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, ArrowRight, ShieldCheck, Globe2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, inputClass, labelClass } from '../ui/Button';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, enterLocalPreview, cloudConfigured } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState<'India' | 'Pakistan' | 'Other'>('India');
  const [template, setTemplate] = useState<'blueprint' | 'blank'>('blueprint');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp({ email, password, displayName, country, template });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      if (msg.toLowerCase().includes('confirm your address')) {
        setInfo(msg);
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-canvas">
      {/* Ambient Aurora Backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-aurora-slow absolute -left-32 -top-32 h-[540px] w-[540px] rounded-full bg-amber-400/10 blur-[120px]" />
        <div className="animate-aurora-slow absolute -bottom-40 right-0 h-[560px] w-[560px] rounded-full bg-emerald-500/10 blur-[130px]" />
        <div className="subtle-grid absolute inset-0 opacity-60" />
      </div>

      {/* Left Editorial Hero */}
      <div className="relative hidden flex-1 flex-col justify-between p-12 lg:flex xl:p-16">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10">
            <Sparkles className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <p className="font-semibold tracking-tight text-primary">Sanctuary 2027</p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Private Personal Diary</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl"
        >
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-subtle bg-surface/70 px-3.5 py-1 text-xs font-medium text-secondary backdrop-blur">
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            100% isolated private vault per account
          </p>
          <h1 className="font-editorial text-6xl leading-[1.03] tracking-tight text-primary xl:text-7xl">
            Build the person you want to meet on{' '}
            <span className="italic text-amber-400">December 31, 2027.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-secondary">
            A calm, fully editable space for daily habits, honest reflections, trading execution,
            reading notes, and USD-first financial discipline — strictly private for each of you.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-emerald-400" />
              <p className="text-sm font-semibold text-primary">Zero cross-visibility</p>
              <p className="mt-1 text-xs text-muted">
                Completely separate goals, logs, finances, and journal entries for each account.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <Globe2 className="mb-2 h-5 w-5 text-amber-400" />
              <p className="text-sm font-semibold text-primary">USD-first currency</p>
              <p className="mt-1 text-xs text-muted">
                Built for India & Pakistan in USD ($), with optional live-editable INR / PKR view.
              </p>
            </div>
          </div>
        </motion.div>

        <div className="flex items-center gap-6 text-xs text-muted">
          <span>Editable 4-stage roadmap</span>
          <span className="h-1 w-1 rounded-full bg-amber-400/50" />
          <span>Bad-day recovery mode</span>
          <span className="h-1 w-1 rounded-full bg-amber-400/50" />
          <span>GitHub Pages ready</span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="relative z-10 flex w-full flex-col items-center justify-center px-5 py-10 lg:w-[500px] lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="glass-panel w-full max-w-md rounded-3xl p-7 shadow-2xl sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10">
                <Sparkles className="h-4 w-4 text-amber-400" />
              </div>
              <span className="font-semibold text-primary">Sanctuary 2027</span>
            </div>
          </div>

          <div className="mb-6 flex rounded-xl border border-subtle bg-surface-muted/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-surface text-primary shadow-sm'
                  : 'text-muted hover:text-primary'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-surface text-primary shadow-sm'
                  : 'text-muted hover:text-primary'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="font-editorial text-3xl text-primary">
            {mode === 'login' ? 'Welcome back' : 'Claim your private diary'}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {cloudConfigured
              ? 'Connected to Supabase Cloud Sync with strict per-user privacy.'
              : 'Running in Local Private Vault mode. You can connect Supabase cloud sync anytime in Settings.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className={labelClass}>Your name</label>
                  <input
                    required
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Umar or Aarav"
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Home currency view</label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value as 'India' | 'Pakistan' | 'Other')}
                      className={inputClass}
                    >
                      <option value="India">India (USD + INR)</option>
                      <option value="Pakistan">Pakistan (USD + PKR)</option>
                      <option value="Other">USD Only</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Starting layout</label>
                    <select
                      value={template}
                      onChange={(e) => setTemplate(e.target.value as 'blueprint' | 'blank')}
                      className={inputClass}
                    >
                      <option value="blueprint">2027 Blueprint</option>
                      <option value="blank">Blank Slate</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className={labelClass}>Email address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
                autoComplete="email"
              />
            </div>

            <div>
              <label className={labelClass}>Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={inputClass}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400">
                {info}
              </div>
            )}

            <Button type="submit" disabled={submitting} size="lg" className="w-full">
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Open My Private Diary'
                : 'Create Private Vault'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {!cloudConfigured && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted">
                <span className="h-px flex-1 border-t border-subtle" />
                <span>or</span>
                <span className="h-px flex-1 border-t border-subtle" />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={submitting}
                className="w-full"
                onClick={async () => {
                  setError(null);
                  setSubmitting(true);
                  try {
                    await enterLocalPreview();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Could not open preview.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                Explore Locally (No Login)
              </Button>
            </div>
          )}

          <p className="mt-5 text-center text-[11px] leading-relaxed text-muted">
            Every habit, target, currency setting, and journal note stays strictly private to your login
            and can be edited anytime.
          </p>
        </motion.div>
      </div>
    </div>
  );
};
