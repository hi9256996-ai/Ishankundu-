import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    authMode,
    setAuthMode,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useApp();

  const [role, setRole] = useState<'customer' | 'seller'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      if (resetMode) {
        if (!email.trim()) throw new Error('Enter your account email.');
        await sendPasswordReset(email);
        setInfoMsg('Password reset link sent to your email.');
        setResetMode(false);
      } else if (authMode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (name.trim().length < 2) throw new Error('Enter your display name (at least 2 characters).');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await signUpWithEmail(name, email, password, role);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle(role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1322] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 id="auth-modal-title" className="text-xl font-bold text-white">
            {resetMode ? 'Reset Password' : authMode === 'signin' ? 'Sign In to FRAGZIVO' : 'Create FRAGZIVO Account'}
          </h2>
          <button
            type="button"
            aria-label="Close sign in dialog"
            onClick={() => setAuthModalOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!resetMode && (
          <div className="space-y-2">
            <span className="text-xs text-slate-400">Account type (free to join)</span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#060913] border border-white/10">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  role === 'customer' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setRole('seller')}
                className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                  role === 'seller' ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Creator / Seller
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full py-2.5 px-4 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-semibold text-white transition-colors disabled:opacity-50"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px flex-1 bg-white/10" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {!resetMode && authMode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1">
                Display Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Edits"
                className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          {!resetMode && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2.5 rounded-xl bg-[#060913] border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          )}

          {errorMsg && <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">{errorMsg}</p>}
          {infoMsg && <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">{infoMsg}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            {busy ? 'Please wait...' : resetMode ? 'Send Reset Link' : authMode === 'signin' ? 'Sign In' : 'Create Free Account'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <button
            type="button"
            onClick={() => {
              setResetMode(false);
              setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
              setErrorMsg(null);
            }}
            className="hover:text-cyan-300 underline-offset-4 hover:underline"
          >
            {authMode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </button>
          <button
            type="button"
            onClick={() => {
              setResetMode(!resetMode);
              setErrorMsg(null);
            }}
            className="hover:text-cyan-300"
          >
            {resetMode ? 'Back to sign in' : 'Forgot password?'}
          </button>
        </div>
      </div>
    </div>
  );
};
