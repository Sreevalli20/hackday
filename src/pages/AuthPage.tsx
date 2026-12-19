import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Info, Shield } from 'lucide-react';
import { loginLocalUser, registerLocalUser } from '../lib/storage';
import type { UserAccount } from '../types/forensic';

export function AuthPage({
  initialMode = 'login',
  onSuccess,
  onEnterDemo,
  onBack,
}: {
  initialMode?: 'login' | 'register';
  onSuccess: (user: UserAccount, isNew: boolean) => void;
  onEnterDemo: () => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const user = await registerLocalUser({
          name,
          email: cleanEmail,
          password,
          organization,
        });
        onSuccess(user, true);
      } else {
        const user = await loginLocalUser(cleanEmail, password);
        onSuccess(user, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign-in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to overview
        </button>
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-violet-400" />
          <span className="font-display text-sm font-bold tracking-tight text-white">
            FORENSICQUERY
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md rounded-xl border border-[#1E2A44] bg-[#0C1220] p-7 sm:p-8 shadow-2xl"
        >
          <h1 className="font-display text-2xl font-bold text-white">
            {mode === 'login' ? 'Sign in to workspace' : 'Create local account'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Access your saved investigations, uploaded documents, and query history.
          </p>

          {/* Segmented Mode Switch */}
          <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080C17] border border-[#1C263E]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-medium rounded-md transition-colors ${
                mode === 'login' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-xs font-medium rounded-md transition-colors ${
                mode === 'register' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Patel"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Organization (optional)
                  </label>
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Review Team"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@example.org"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#1E2A44] bg-[#080C17] text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                required
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[11px] text-slate-500">
            <div className="h-px flex-1 bg-[#1C263E]" />
            <span>OR</span>
            <div className="h-px flex-1 bg-[#1C263E]" />
          </div>

          <button
            type="button"
            onClick={onEnterDemo}
            className="w-full py-2.5 text-sm font-medium text-cyan-200 border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/15 rounded-lg transition-colors"
          >
            Continue with Demo Access (Judges)
          </button>

          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#1C263E] bg-[#080C17] p-3 text-[11px] text-slate-400 leading-relaxed">
            <Info className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <span>
              Local browser authentication is active with salted SHA-256 hashing because cloud
              Firebase setup was declined. Demo access loads a separate sandbox account with
              fictional sample data.
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
