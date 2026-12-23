import { useEffect, useState } from 'react';
import { Check, X, ThumbsUp } from 'lucide-react';
import { supabase, todayISO, formatDateShort, type TipRow, type VoteRow } from '@/lib/supabase';

function TipStatus({ hit }: { hit: number }) {
  if (hit === 1) return <span className="status-hit inline-flex items-center justify-center w-5 h-5 bg-green-500 text-white rounded-full text-[11px]"><Check className="w-3 h-3" /></span>;
  if (hit === 2) return <span className="status-miss inline-flex items-center justify-center w-5 h-5 bg-red-500 text-white rounded-full text-[11px]"><X className="w-3 h-3" /></span>;
  return null;
}

export function TipsPage() {
  const today = todayISO();
  const [tips, setTips] = useState<TipRow[]>([]);
  const [votes, setVotes] = useState<{ num: number; count: number }[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [voted, setVoted] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadVotes = () => {
    supabase
      .from('votes')
      .select('number')
      .eq('result_date', today)
      .then(({ data }: { data: VoteRow[] | null }) => {
        const counts = new Map<number, number>();
        for (const v of data ?? []) counts.set(v.number, (counts.get(v.number) ?? 0) + 1);
        setVotes(Array.from({ length: 10 }, (_, n) => ({ num: n, count: counts.get(n) ?? 0 })));
      });
  };

  useEffect(() => {
    document.title = 'Daily 8 Bazi Tips | ROYAL CLUB MEMBERS';
    supabase
      .from('tips')
      .select('*')
      .eq('result_date', today)
      .order('bazi_number')
      .then(({ data }) => setTips(data ?? []));
    loadVotes();
    setVoted(localStorage.getItem(`voted_${today}`) === '1');
    const interval = setInterval(loadVotes, 5000);
    return () => clearInterval(interval);
  }, [today]);

  const castVote = async () => {
    if (selected === null) {
      setMessage('Please select a number to vote.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('votes').insert({ result_date: today, number: selected });
    setSubmitting(false);
    if (error) {
      setMessage('Error casting vote. Please try again.');
      return;
    }
    localStorage.setItem(`voted_${today}`, '1');
    setVoted(true);
    setMessage('Your vote has been cast.');
    loadVotes();
  };

  const total = votes.reduce((s, v) => s + v.count, 0);

  return (
    <div className="max-w-2xl mx-auto px-3 py-4">
      <h2 className="text-center font-black text-xl uppercase tracking-wide text-slate-900 dark:text-yellow-400 my-4">
        Daily 8 Bazi Tips
      </h2>

      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg overflow-hidden border border-slate-200 dark:border-slate-700 mb-8">
        <table className="tips-table w-full text-sm">
          <thead>
            <tr className="bg-yellow-400 text-slate-900">
              <th className="py-2.5 font-bold">Tip of the Day</th>
              <th className="py-2.5 font-bold">{formatDateShort(today)}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }, (_, i) => {
              const tip = tips.find((t) => t.bazi_number === i + 1);
              return (
                <tr key={i} className={i % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-800/60'}>
                  <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                    {i + 1} Bazi <TipStatus hit={tip?.hit ?? 0} />
                  </td>
                  <td className="px-4 py-2.5 text-center font-bold text-slate-900 dark:text-yellow-400">
                    {tip?.numbers ?? '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="text-center font-black text-lg uppercase tracking-wide text-slate-900 dark:text-yellow-400 my-4">
        Vote: Best Prediction (0-9)
      </h2>

      <div className="vote-grid grid grid-cols-5 gap-2.5 max-w-md mx-auto mb-4">
        {Array.from({ length: 10 }, (_, n) => (
          <button
            key={n}
            onClick={() => !voted && setSelected(n)}
            disabled={voted}
            className={`vote-btn aspect-square rounded-full border-2 font-black text-lg transition-all ${
              selected === n
                ? 'bg-yellow-400 border-yellow-400 text-slate-900 scale-110 shadow-lg'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-yellow-400'
            } ${voted ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="text-center mb-8">
        <button
          onClick={castVote}
          disabled={voted || submitting}
          className="btn-secondary px-10 py-3 rounded-xl font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {voted ? 'VOTE CASTED' : submitting ? 'CASTING...' : 'CAST VOTE'}
        </button>
        {message && (
          <p className={`mt-2 text-sm font-medium ${voted ? 'text-green-600' : 'text-slate-500'}`}>{message}</p>
        )}
      </div>

      <h2 className="text-center font-black text-lg uppercase tracking-wide text-slate-900 dark:text-yellow-400 mb-3 flex items-center justify-center gap-2">
        <ThumbsUp className="w-5 h-5 text-red-600" />
        Live Vote Results
      </h2>
      <div className="vote-results grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white dark:bg-slate-800 rounded-xl shadow p-3 border border-slate-200 dark:border-slate-700 mb-8">
        {votes.map((v) => {
          const pct = total > 0 ? (v.count / total) * 100 : 0;
          return (
            <div key={v.num} className="vote-item flex items-center gap-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg p-2">
              <span className="vote-circle shrink-0 w-7 h-7 rounded-full bg-yellow-400 text-slate-900 font-black text-sm flex items-center justify-center">
                {v.num}
              </span>
              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-0.5">
                  <span>{v.count} Votes</span>
                  <span>{pct.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                  <div className="vote-bar h-full bg-green-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
        {total === 0 && <p className="col-span-full text-center text-slate-500 text-sm py-2">No votes yet today. Be the first to vote!</p>}
      </div>
    </div>
  );
}
