import { useEffect, useState } from 'react';
import { Lock, LogOut, Save, CheckCircle2, XCircle, Plus, Trash2 } from 'lucide-react';
import { supabase, todayISO, type ResultRow, type TipRow } from '@/lib/supabase';

type Tab = 'results' | 'tips' | 'rates' | 'payments' | 'settings';

interface AdminPaymentRow {
  id: string;
  user_id: string;
  payment_type: string;
  amount: number;
  transaction_id: string;
  screenshot_path: string;
  status: string;
  receipt_id: string | null;
  created_at: string;
}

interface RateRow {
  id: string;
  item_name: string;
  price: number;
  payout_multiplier: number | null;
  description: string;
  sort_order: number;
  published: boolean;
}

function RatesEditor() {
  const [rates, setRates] = useState<RateRow[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('market_rates').select('*').order('sort_order').then(({ data }) => setRates(data ?? []));
  }, []);

  const update = (id: string, field: keyof RateRow, value: string | number | boolean | null) => {
    setSaved(false);
    setRates((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    setSaved(false);
    setRates((prev) => [...prev, { id: `new-${Date.now()}`, item_name: '', price: 0, payout_multiplier: null, description: '', sort_order: prev.length, published: true }]);
  };

  const removeRow = (id: string) => {
    setSaved(false);
    setRates((prev) => prev.filter((r) => r.id !== id));
    if (!id.startsWith('new-')) supabase.from('market_rates').delete().eq('id', id);
  };

  const save = async () => {
    setBusy(true);
    const rows = rates.map((r, i) => ({
      ...(r.id.startsWith('new-') ? {} : { id: r.id }),
      item_name: r.item_name,
      price: Number(r.price) || 0,
      payout_multiplier: r.payout_multiplier === null ? null : Number(r.payout_multiplier),
      description: r.description,
      sort_order: i,
      published: r.published,
    }));
    const { error } = await supabase.from('market_rates').upsert(rows);
    setBusy(false);
    if (!error) {
      setSaved(true);
      const { data } = await supabase.from('market_rates').select('*').order('sort_order');
      setRates(data ?? []);
    }
  };

  return (
    <div>
      <div className="space-y-2 mb-4">
        {rates.map((r) => (
          <div key={r.id} className="bg-white dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700 grid grid-cols-2 md:grid-cols-6 gap-2 items-center">
            <input value={r.item_name} onChange={(e) => update(r.id, 'item_name', e.target.value)} placeholder="Item name"
              className="px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm col-span-2 md:col-span-1" />
            <input type="number" min="0" value={r.price} onChange={(e) => update(r.id, 'price', e.target.value)} placeholder="Price"
              className="px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm" />
            <input type="number" min="0" step="0.1" value={r.payout_multiplier ?? ''} onChange={(e) => update(r.id, 'payout_multiplier', e.target.value === '' ? null : e.target.value)} placeholder="Payout x"
              className="px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm" />
            <input value={r.description} onChange={(e) => update(r.id, 'description', e.target.value)} placeholder="Description"
              className="px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm col-span-2" />
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={r.published} onChange={(e) => update(r.id, 'published', e.target.checked)} className="w-4 h-4 accent-yellow-500" />
              Published
            </label>
            <button onClick={() => removeRow(r.id)} className="p-2 rounded-md text-red-600 hover:bg-red-50 justify-self-end" aria-label="Delete rate">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={addRow} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 font-bold text-sm hover:border-yellow-400 transition">
          <Plus className="w-4 h-4" /> Add Rate
        </button>
        <button onClick={save} disabled={busy} className="btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold disabled:opacity-50">
          <Save className="w-4 h-4" /> {busy ? 'Saving...' : 'Save Rates'}
        </button>
        {saved && <span className="text-green-600 font-bold text-sm">Saved. Public page updated.</span>}
      </div>
    </div>
  );
}

function PaymentsVerifier() {
  const [rows, setRows] = useState<AdminPaymentRow[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    supabase.from('payments').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data ?? []));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (rows.length === 0) return;
    supabase.from('profiles').select('id, username').in('id', rows.map((r) => r.user_id))
      .then(({ data }) => { if (data) setUsernames(Object.fromEntries(data.map((p) => [p.id, p.username]))); });
  }, [rows]);

  const approve = async (id: string) => {
    setMsg('');
    const { data, error } = await supabase.rpc('approve_payment', { p_payment_id: id });
    if (error) setMsg('Approval failed.');
    else setMsg(`Approved. Receipt ID: ${data}`);
    load();
  };

  const reject = async (id: string) => {
    setMsg('');
    const { error } = await supabase.rpc('reject_payment', { p_payment_id: id });
    if (error) setMsg('Rejection failed.');
    else setMsg('Payment rejected.');
    load();
  };

  const viewScreenshot = async (path: string) => {
    const { data } = await supabase.storage.from('receipts').createSignedUrl(path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  return (
    <div>
      {msg && <p className="text-sm font-bold text-green-600 mb-3">{msg}</p>}
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500 py-6">No payment submissions yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((p) => (
            <div key={p.id} className="bg-white dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <div className="font-black text-slate-900 dark:text-yellow-400 capitalize">
                  {p.payment_type} · ₹{Number(p.amount).toFixed(0)} · {usernames[p.user_id] ?? '...'}
                </div>
                <div className="text-xs text-slate-500">Ref: {p.transaction_id} · {new Date(p.created_at).toLocaleDateString()}</div>
                {p.receipt_id && <div className="text-xs font-bold text-green-600">Receipt: {p.receipt_id}</div>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => viewScreenshot(p.screenshot_path)} className="px-3 py-1.5 rounded-md text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 transition">
                  View Screenshot
                </button>
                {p.status === 'pending' && (
                  <>
                    <button onClick={() => approve(p.id)} className="p-2 rounded-md bg-green-600 text-white hover:bg-green-500 transition" aria-label="Approve">
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => reject(p.id)} className="p-2 rounded-md bg-red-600 text-white hover:bg-red-500 transition" aria-label="Reject">
                      <XCircle className="w-4 h-4" />
                    </button>
                  </>
                )}
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${p.status === 'approved' ? 'bg-green-100 text-green-800' : p.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {p.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminSetup({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await supabase.rpc('claim_admin_setup', {
      p_email: email,
      p_password: password,
      p_username: username,
    });
    if (err) {
      setError(err.message.includes('already') ? 'Admin setup was already completed. Sign in instead.' : err.message || 'Setup failed.');
      setBusy(false);
      return;
    }
    await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    onDone();
  };

  return (
    <div className="max-w-sm mx-auto mt-10 bg-yellow-50 dark:bg-slate-800 rounded-2xl shadow-lg p-6 border-2 border-yellow-400">
      <div className="flex items-center justify-center gap-2 mb-2 text-slate-900 dark:text-yellow-400">
        <Lock className="w-5 h-5" />
        <h2 className="font-black text-lg uppercase tracking-wide">First-Time Admin Setup</h2>
      </div>
      <p className="text-xs text-slate-500 text-center mb-4">Create the first admin account. This screen locks permanently once setup is complete.</p>
      <form onSubmit={submit} className="space-y-3">
        <input required placeholder="Admin username" value={username} onChange={(e) => setUsername(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400" />
        <input type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400" />
        <input type="password" required minLength={6} placeholder="Choose a password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400" />
        {error && <p className="text-red-600 text-sm font-medium">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 rounded-lg font-bold disabled:opacity-50">
          {busy ? 'Setting up...' : 'Create Admin Account'}
        </button>
      </form>
    </div>
  );
}

interface SettingsState {
  site_name: string;
  ticker_text: string;
  whatsapp_number: string;
  upi_id: string;
  upi_instructions: string;
}

function AdminLogin({ onOk }: { onOk: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError('Sign-in failed. Check your email and password.');
      return;
    }
    const { data: adminRow } = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (!adminRow) {
      await supabase.auth.signOut();
      setError('This account is not an admin.');
      return;
    }
    onOk();
  };

  return (
    <div className="max-w-sm mx-auto mt-10 bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-6 border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-center gap-2 mb-6 text-slate-900 dark:text-yellow-400">
        <Lock className="w-5 h-5" />
        <h2 className="font-black text-lg uppercase tracking-wide">Admin Sign In</h2>
      </div>
      <form onSubmit={signIn} className="space-y-4">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-yellow-400 outline-none"
        />
        <input
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-yellow-400 outline-none"
        />
        {error && <p className="text-red-600 text-sm font-medium">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 rounded-lg font-bold disabled:opacity-50">
          {busy ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}

function ResultsEditor({ date }: { date: string }) {
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('results').select('*').eq('result_date', date).order('bazi_number').then(({ data }) => setRows(data ?? []));
  }, [date]);

  const cell = (bazi: number) => rows.find((r) => r.bazi_number === bazi);

  const update = (bazi: number, field: 'patti' | 'single' | 'declared', value: string | boolean) => {
    setSaved(false);
    setRows((prev) => {
      const existing = prev.find((r) => r.bazi_number === bazi);
      if (existing) {
        return prev.map((r) => (r.bazi_number === bazi ? { ...r, [field]: value } : r));
      }
      const base: ResultRow = {
        id: '',
        result_date: date,
        bazi_number: bazi,
        patti: '-',
        single: '-',
        declared: false,
        created_at: '',
        updated_at: '',
        [field]: value,
      };
      return [...prev, base].sort((a, b) => a.bazi_number - b.bazi_number);
    });
  };

  const save = async () => {
    setBusy(true);
    const payload = rows.map(({ id, created_at, updated_at, ...rest }) => {
      void id; void created_at; void updated_at;
      return { ...rest, result_date: date, patti: rest.patti || '-', single: rest.single || '-' };
    });
    const { error } = await supabase.from('results').upsert(payload, { onConflict: 'result_date,bazi_number' });
    setBusy(false);
    if (!error) {
      setSaved(true);
      const { data } = await supabase.from('results').select('*').eq('result_date', date).order('bazi_number');
      setRows(data ?? []);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {Array.from({ length: 8 }, (_, i) => {
          const row = cell(i + 1);
          return (
            <div key={i} className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="text-xs font-bold text-slate-500 mb-2 uppercase">Bazi {i + 1}</div>
              <input
                value={row?.patti ?? ''}
                onChange={(e) => update(i + 1, 'patti', e.target.value)}
                placeholder="Patti (e.g. 470)"
                maxLength={3}
                className="w-full px-2 py-1.5 mb-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <input
                value={row?.single ?? ''}
                onChange={(e) => update(i + 1, 'single', e.target.value)}
                placeholder="Single (0-9)"
                maxLength={1}
                className="w-full px-2 py-1.5 mb-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={row?.declared ?? false}
                  onChange={(e) => update(i + 1, 'declared', e.target.checked)}
                  className="w-4 h-4 accent-yellow-500"
                />
                Declared
              </label>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold disabled:opacity-50">
          <Save className="w-4 h-4" /> {busy ? 'Saving...' : 'Save Results'}
        </button>
        {saved && <span className="text-green-600 font-bold text-sm">Saved. Public page updated.</span>}
      </div>
    </div>
  );
}

function TipsEditor({ date }: { date: string }) {
  const [rows, setRows] = useState<TipRow[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('tips').select('*').eq('result_date', date).order('bazi_number').then(({ data }) => setRows(data ?? []));
  }, [date]);

  const update = (bazi: number, field: 'numbers' | 'hit', value: string | number) => {
    setSaved(false);
    setRows((prev) => {
      const existing = prev.find((r) => r.bazi_number === bazi);
      if (existing) return prev.map((r) => (r.bazi_number === bazi ? { ...r, [field]: value } : r));
      return [...prev, { id: '', result_date: date, bazi_number: bazi, numbers: '-', hit: 0, created_at: '', updated_at: '', [field]: value }]
        .sort((a, b) => a.bazi_number - b.bazi_number);
    });
  };

  const save = async () => {
    setBusy(true);
    const payload = rows.map(({ id, created_at, updated_at, ...rest }) => {
      void id; void created_at; void updated_at;
      return { ...rest, result_date: date, numbers: rest.numbers || '-' };
    });
    const { error } = await supabase.from('tips').upsert(payload, { onConflict: 'result_date,bazi_number' });
    setBusy(false);
    if (!error) setSaved(true);
  };

  return (
    <div>
      <div className="space-y-2 mb-4">
        {Array.from({ length: 8 }, (_, i) => {
          const row = rows.find((r) => r.bazi_number === i + 1);
          return (
            <div key={i} className="flex items-center gap-3 bg-white dark:bg-slate-800 rounded-lg p-2.5 border border-slate-200 dark:border-slate-700">
              <span className="w-20 text-sm font-bold text-slate-600 dark:text-slate-300 shrink-0">{i + 1} Bazi</span>
              <input
                value={row?.numbers ?? ''}
                onChange={(e) => update(i + 1, 'numbers', e.target.value)}
                placeholder="e.g. 0,2,4,6,8"
                className="flex-1 px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <select
                value={row?.hit ?? 0}
                onChange={(e) => update(i + 1, 'hit', Number(e.target.value))}
                className="px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm"
              >
                <option value={0}>Unmarked</option>
                <option value={1}>Hit (green)</option>
                <option value={2}>Miss (red)</option>
              </select>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold disabled:opacity-50">
          <Save className="w-4 h-4" /> {busy ? 'Saving...' : 'Save Tips'}
        </button>
        {saved && <span className="text-green-600 font-bold text-sm">Saved. Public page updated.</span>}
      </div>
    </div>
  );
}

function SettingsEditor() {
  const [state, setState] = useState<SettingsState>({
    site_name: '',
    ticker_text: '',
    whatsapp_number: '',
    upi_id: '',
    upi_instructions: '',
  });
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('settings').select('key, value').then(({ data }) => {
      if (data) {
        setState((prev) => {
          const next = { ...prev };
          for (const row of data) if (row.key in next) next[row.key] = row.value;
          return next;
        });
      }
    });
  }, []);

  const save = async () => {
    setBusy(true);
    const rows = Object.entries(state).map(([key, value]) => ({ key, value }));
    const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' });
    setBusy(false);
    if (!error) setSaved(true);
  };

  const field = (key: keyof SettingsState, label: string, textarea = false) => (
    <div key={key}>
      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">{label}</label>
      {textarea ? (
        <textarea
          rows={3}
          value={state[key]}
          onChange={(e) => { setSaved(false); setState({ ...state, [key]: e.target.value }); }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-yellow-400"
        />
      ) : (
        <input
          value={state[key]}
          onChange={(e) => { setSaved(false); setState({ ...state, [key]: e.target.value }); }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-yellow-400"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-4 max-w-xl">
      {field('site_name', 'Site Name')}
      {field('ticker_text', 'Ticker Text (live bar)', true)}
      {field('whatsapp_number', 'WhatsApp Business Number')}
      {field('upi_id', 'UPI ID')}
      {field('upi_instructions', 'UPI Payment Instructions', true)}
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="btn-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold disabled:opacity-50">
          <Save className="w-4 h-4" /> {busy ? 'Saving...' : 'Save Settings'}
        </button>
        {saved && <span className="text-green-600 font-bold text-sm">Saved.</span>}
      </div>
    </div>
  );
}

export function AdminPage() {
  const [session, setSession] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [setupDone, setSetupDone] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('results');
  const [date, setDate] = useState(todayISO());

  useEffect(() => {
    document.title = 'Admin Panel | ROYAL CLUB MEMBERS';
    supabase.from('admins').select('user_id', { count: 'exact', head: true }).then(({ count }) => {
      setSetupDone((count ?? 0) > 0);
    });
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { data: adminRow } = await supabase.from('admins').select('user_id').eq('user_id', data.session!.user.id).maybeSingle();
        setIsAdmin(!!adminRow);
        setSession(data.session);
      }
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) setIsAdmin(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
  };

  if (loading || setupDone === null) return <p className="text-center py-20 text-slate-500">Loading...</p>;
  if (!session || !isAdmin) {
    if (!setupDone) return <AdminSetup onDone={() => { setSetupDone(true); setIsAdmin(true); }} />;
    return <AdminLogin onOk={() => setIsAdmin(true)} />;
  }

  return (
    <div className="max-w-5xl mx-auto px-3 py-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-black text-xl uppercase tracking-wide text-slate-900 dark:text-yellow-400">Admin Panel</h2>
        <button onClick={signOut} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-bold hover:bg-slate-700 transition">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {(['results', 'tips', 'rates', 'payments', 'settings'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-bold capitalize transition ${
              tab === t ? 'bg-yellow-400 text-slate-900' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {(tab === 'results' || tab === 'tips') && (
        <div className="mb-4">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm"
          />
        </div>
      )}

      {tab === 'results' && <ResultsEditor date={date} />}
      {tab === 'tips' && <TipsEditor date={date} />}
      {tab === 'rates' && <RatesEditor />}
      {tab === 'payments' && <PaymentsVerifier />}
      {tab === 'settings' && <SettingsEditor />}
    </div>
  );
}
