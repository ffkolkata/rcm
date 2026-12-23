import { useState } from 'react';
import { LogIn, UserPlus, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    if (mode === 'login') {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError('Sign-in failed. Check your email and password.');
      else await refreshProfile();
      setBusy(false);
      return;
    }

    const { data, error: err } = await supabase.auth.signUp({ email, password });
    if (err) {
      setError(err.message.includes('already') ? 'An account with this email already exists.' : 'Sign-up failed. Please try again.');
      setBusy(false);
      return;
    }
    if (!data.user) {
      setError('Sign-up failed. Please try again.');
      setBusy(false);
      return;
    }
    const { error: profileErr } = await supabase.rpc('create_profile', {
      p_username: username,
      p_referral_code: referralCode.trim() || null,
    });
    if (profileErr) {
      setError(profileErr.message || 'Could not create your profile.');
      setBusy(false);
      return;
    }
    await refreshProfile();
    setBusy(false);
  };

  return (
    <div className="max-w-sm mx-auto mt-8 mb-16 bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-center gap-2 mb-6 text-slate-900 dark:text-yellow-400">
        <Crown className="w-5 h-5" />
        <h2 className="font-black text-lg uppercase tracking-wide">
          {mode === 'login' ? 'Member Login' : 'Join Royal Club'}
        </h2>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {mode === 'register' && (
          <input
            required
            placeholder="Username (3-20 letters/numbers)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400"
          />
        )}
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400"
        />
        {mode === 'register' && (
          <input
            placeholder="Referral code (optional)"
            value={referralCode}
            onChange={(e) => setReferralCode(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400"
          />
        )}
        {error && <p className="text-red-600 text-sm font-medium">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="btn-primary w-full py-2.5 rounded-lg font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        {mode === 'login' ? (
          <>New to the club? <a href="#/register" className="font-bold text-yellow-600 hover:underline">Create an account</a></>
        ) : (
          <>Already a member? <a href="#/login" className="font-bold text-yellow-600 hover:underline">Sign in</a></>
        )}
      </p>
    </div>
  );
}
