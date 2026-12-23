import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface RateRow {
  id: string;
  item_name: string;
  price: number;
  payout_multiplier: number | null;
  description: string;
}

export function RatesPage() {
  const [rates, setRates] = useState<RateRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Market Rates | ROYAL CLUB MEMBERS';
    supabase
      .from('market_rates')
      .select('id, item_name, price, payout_multiplier, description')
      .eq('published', true)
      .order('sort_order')
      .then(({ data, error: err }) => {
        if (err) setError('Could not load market rates.');
        else setRates(data ?? []);
      });
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-3 py-4">
      <h2 className="flex items-center justify-center gap-2 font-black text-xl uppercase tracking-wide text-slate-900 dark:text-yellow-400 my-4">
        <TrendingUp className="w-6 h-6 text-red-600" />
        Market Rates & Payouts
      </h2>
      <p className="text-center text-sm text-slate-500 mb-6">
        Current game pricing and payout chart. Updated by the club admin.
      </p>

      {error && <div className="bg-red-100 border border-red-300 text-red-700 rounded-lg px-4 py-2 mb-4 text-sm">{error}</div>}

      {rates.length === 0 && !error && (
        <p className="text-center text-slate-500 text-sm py-10">No market rates published yet. Check back soon.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {rates.map((r) => (
          <div key={r.id} className="bg-white dark:bg-slate-800 rounded-2xl shadow p-4 border border-slate-200 dark:border-slate-700 hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-black text-slate-900 dark:text-yellow-400">{r.item_name}</div>
                {r.description && <div className="text-xs text-slate-500 mt-0.5">{r.description}</div>}
              </div>
              <div className="text-right shrink-0">
                <div className="text-2xl font-black text-red-600">₹{Number(r.price).toFixed(0)}</div>
                {r.payout_multiplier !== null && (
                  <div className="text-xs font-bold text-green-600">{Number(r.payout_multiplier)}x payout</div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
