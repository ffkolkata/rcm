import { useEffect, useState } from 'react';
import { Copy, Share2, Upload, Receipt, Send, CircleDollarSign, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSettings as useSettingsValue } from '@/lib/useSettings';
import { useAuth } from '@/lib/auth';

interface PaymentRow {
  id: string;
  payment_type: string;
  amount: number;
  transaction_id: string;
  status: string;
  receipt_id: string | null;
  admin_note: string | null;
  created_at: string;
}

interface ReferralRow {
  id: string;
  amount: number;
  status: string;
  referred_user_id: string;
  created_at: string;
}

export function DashboardPage() {
  const { user, profile, refreshProfile } = useAuth();
  const settings = useSettingsValue();
  const [tab, setTab] = useState<'referrals' | 'payments'>('referrals');
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [referredNames, setReferredNames] = useState<Record<string, string>>({});

  const [payType, setPayType] = useState<'donate' | 'transfer'>('donate');
  const [amount, setAmount] = useState('');
  const [txnId, setTxnId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [payMsg, setPayMsg] = useState('');
  const [payBusy, setPayBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('payments').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setPayments(data ?? []));
    supabase.from('referral_earnings').select('*').eq('referrer_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setReferrals(data ?? []));
  }, [user, payments.length]);

  useEffect(() => {
    if (!user || referrals.length === 0) return;
    supabase.from('profiles').select('id, username').in('id', referrals.map((r) => r.referred_user_id))
      .then(({ data }) => {
        if (data) setReferredNames(Object.fromEntries(data.map((p) => [p.id, p.username])));
      });
  }, [user, referrals]);

  if (!user || !profile) return null;

  const referralLink = `${window.location.origin}${window.location.pathname}#/register?ref=${profile.referral_code}`;
  const totalEarned = referrals.reduce((s, r) => s + Number(r.amount), 0);

  const whatsappHref = () => {
    const num = settings.whatsapp_number.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Hello ROYAL CLUB MEMBERS,\nUser ID: ${user.id}\nUsername: ${profile.username}\nType: ${payType}\nAmount: ${amount}\nReference: ${txnId}`
    );
    return `https://wa.me/${num}?text=${text}`;
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayMsg('');
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setPayMsg('Enter a valid amount.');
      return;
    }
    if (!file) {
      setPayMsg('Attach your payment screenshot.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPayMsg('Screenshot must be under 5 MB.');
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setPayMsg('Screenshot must be PNG, JPG or WebP.');
      return;
    }
    setPayBusy(true);
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: upErr } = await supabase.storage.from('receipts').upload(path, file, { upsert: false });
    if (upErr) {
      setPayMsg('Could not upload screenshot. Please try again.');
      setPayBusy(false);
      return;
    }
    const { error: insErr } = await supabase.from('payments').insert({
      payment_type: payType,
      amount: amt,
      transaction_id: txnId,
      screenshot_path: path,
    });
    setPayBusy(false);
    if (insErr) {
      setPayMsg('Could not submit payment. Please try again.');
      return;
    }
    setPayMsg('Payment submitted. The admin will verify it shortly.');
    setAmount(''); setTxnId(''); setFile(null);
    const { data } = await supabase.from('payments').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setPayments(data ?? []);
  };

  return (
    <div className="max-w-3xl mx-auto px-3 py-4">
      <h2 className="font-black text-xl uppercase tracking-wide text-slate-900 dark:text-yellow-400 mb-1">
        Welcome, {profile.username}
      </h2>
      <p className="text-sm text-slate-500 mb-4">Your member dashboard.</p>

      <div className="flex gap-2 mb-4">
        {(['referrals', 'payments'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-bold capitalize transition ${
              tab === t ? 'bg-yellow-400 text-slate-900' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {t === 'referrals' ? 'My Referrals' : 'Payments & Receipts'}
          </button>
        ))}
      </div>

      {tab === 'referrals' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-slate-900 dark:text-yellow-400 font-bold mb-3">
              <Users className="w-5 h-5" /> Your Referral Code
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="bg-yellow-100 dark:bg-slate-700 text-slate-900 dark:text-yellow-400 font-black text-xl px-4 py-2 rounded-lg tracking-widest">
                {profile.referral_code}
              </code>
              <button
                onClick={() => navigator.clipboard.writeText(profile.referral_code)}
                className="p-2.5 rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition"
                aria-label="Copy code"
              ><Copy className="w-4 h-4" /></button>
              <button
                onClick={() => navigator.clipboard.writeText(referralLink)}
                className="p-2.5 rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition"
                aria-label="Copy link"
              ><Copy className="w-4 h-4" /><span className="sr-only">Copy referral link</span></button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Join ROYAL CLUB MEMBERS using my referral link: ${referralLink}`)}`}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-green-600 text-white hover:bg-green-500 transition"
                aria-label="Share on WhatsApp"
              ><Share2 className="w-4 h-4" /></a>
            </div>
            <p className="text-xs text-slate-500 mt-2 break-all">{referralLink}</p>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-slate-900 dark:text-yellow-400 font-bold mb-3">
              <CircleDollarSign className="w-5 h-5" /> Referral Statistics
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl py-3">
                <div className="text-2xl font-black text-slate-900 dark:text-yellow-400">{referrals.length}</div>
                <div className="text-xs text-slate-500 font-semibold uppercase">Referred</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl py-3">
                <div className="text-2xl font-black text-green-600">{totalEarned.toFixed(0)}</div>
                <div className="text-xs text-slate-500 font-semibold uppercase">Earned</div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl py-3">
                <div className="text-2xl font-black text-slate-900 dark:text-yellow-400">{referrals.filter((r) => r.status === 'paid').length}</div>
                <div className="text-xs text-slate-500 font-semibold uppercase">Paid</div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="font-bold text-slate-900 dark:text-yellow-400 mb-3">Referral Registrations</div>
            {referrals.length === 0 ? (
              <p className="text-sm text-slate-500">No referrals yet. Share your code to start earning.</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase text-slate-400 border-b border-slate-200 dark:border-slate-700"><th className="py-2">Member</th><th className="py-2">Amount</th><th className="py-2">Status</th></tr></thead>
                <tbody>
                  {referrals.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 dark:border-slate-700/50">
                      <td className="py-2 font-semibold text-slate-700 dark:text-slate-300">{referredNames[r.referred_user_id] ?? '...'}</td>
                      <td className="py-2 font-bold text-slate-900 dark:text-yellow-400">{Number(r.amount).toFixed(0)}</td>
                      <td className="py-2"><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-4">
          <form onSubmit={submitPayment} className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-yellow-400 font-bold mb-1">
              <Send className="w-5 h-5" /> Submit a Payment
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setPayType('donate')}
                className={`py-2 rounded-lg font-bold text-sm transition ${payType === 'donate' ? 'bg-yellow-400 text-slate-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                DONATE
              </button>
              <button type="button" onClick={() => setPayType('transfer')}
                className={`py-2 rounded-lg font-bold text-sm transition ${payType === 'transfer' ? 'bg-yellow-400 text-slate-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                TRANSFER
              </button>
            </div>
            <input type="number" min="1" step="1" required placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400" />
            <input required placeholder="Transaction ID / Reference" value={txnId} onChange={(e) => setTxnId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-yellow-400" />
            {settings.upi_id && (
              <p className="text-sm bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-lg px-3 py-2">
                Pay <strong>{amount || 'the amount'}</strong> via UPI to <strong>{settings.upi_id}</strong>, then submit here.
                {settings.upi_instructions}
              </p>
            )}
            <label className="block">
              <span className="text-xs font-bold text-slate-500 uppercase">Payment Screenshot (PNG/JPG/WebP, max 5 MB)</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-yellow-400 file:font-bold file:cursor-pointer" />
            </label>
            {settings.whatsapp_number ? (
              <a href={whatsappHref()} target="_blank" rel="noreferrer"
                className="block w-full text-center py-2.5 rounded-lg bg-green-600 text-white font-bold hover:bg-green-500 transition">
                Continue on WhatsApp
              </a>
            ) : (
              <p className="text-xs text-slate-500">WhatsApp number not configured yet by admin.</p>
            )}
            <button type="submit" disabled={payBusy}
              className="btn-primary w-full py-2.5 rounded-lg font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50">
              <Upload className="w-4 h-4" /> {payBusy ? 'Submitting...' : 'Submit Payment'}
            </button>
            {payMsg && <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{payMsg}</p>}
          </form>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-slate-900 dark:text-yellow-400 font-bold mb-3">
              <Receipt className="w-5 h-5" /> Payment History
            </div>
            {payments.length === 0 ? (
              <p className="text-sm text-slate-500">No payments submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3 text-sm">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-yellow-400 capitalize">{p.payment_type} · {Number(p.amount).toFixed(0)}</div>
                      <div className="text-xs text-slate-500">Ref: {p.transaction_id} · {new Date(p.created_at).toLocaleDateString()}</div>
                      {p.receipt_id && <div className="text-xs font-bold text-green-600 mt-1">Receipt: {p.receipt_id}</div>}
                      {p.admin_note && <div className="text-xs text-slate-500 mt-1">Note: {p.admin_note}</div>}
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    paid: 'bg-blue-100 text-blue-800',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${styles[status] ?? 'bg-slate-100 text-slate-700'}`}>
      {status}
    </span>
  );
}
