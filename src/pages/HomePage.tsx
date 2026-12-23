import { useEffect, useState } from 'react';
import { CalendarClock, History } from 'lucide-react';
import { supabase, todayISO, formatDateLong, formatDateShort, BAZI_TIMES, type ResultRow } from '@/lib/supabase';
import { ResultGrid } from '@/components/ResultGrid';
import { RefreshButton } from '@/components/Header';

export function HomePage() {
  const today = todayISO();
  const [todayRows, setTodayRows] = useState<ResultRow[]>([]);
  const [oldGroups, setOldGroups] = useState<{ date: string; rows: ResultRow[] }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Kolkata FF Result Today | ROYAL CLUB MEMBERS';
    supabase
      .from('results')
      .select('*')
      .eq('result_date', today)
      .order('bazi_number')
      .then(({ data, error: err }) => {
        if (err) setError('Could not load results. Please refresh.');
        else setTodayRows(data ?? []);
      });

    supabase
      .from('results')
      .select('*')
      .lt('result_date', today)
      .order('result_date', { ascending: false })
      .order('bazi_number')
      .limit(100)
      .then(({ data }) => {
        if (data) {
          const groups: { [date: string]: ResultRow[] } = {};
          for (const row of data) {
            (groups[row.result_date] ??= []).push(row);
          }
          setOldGroups(Object.entries(groups).map(([date, rows]) => ({ date, rows })));
        }
      });
  }, [today]);

  return (
    <div className="max-w-5xl mx-auto px-3 py-4">
      {error && (
        <div className="bg-red-100 border border-red-300 text-red-700 rounded-lg px-4 py-2 mb-4 text-sm">{error}</div>
      )}

      <div className="result-table-wrapper bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-4 border border-yellow-400/30">
        <h2 className="flex items-center justify-center gap-2 text-center font-black text-lg md:text-xl uppercase tracking-wide text-slate-900 dark:text-yellow-400 mb-4">
          <span className="blink-dot-red" />
          {formatDateLong(today)}
        </h2>
        <ResultGrid rows={todayRows} />
      </div>

      <RefreshButton />

      <h2 className="flex items-center justify-center gap-2 font-black text-lg uppercase tracking-wide text-slate-900 dark:text-yellow-400 my-6">
        <History className="w-5 h-5 text-red-600" />
        Old Results
      </h2>

      {oldGroups.length === 0 && (
        <p className="text-center text-slate-500 text-sm py-6">No old results published yet.</p>
      )}

      {oldGroups.map((group) => (
        <div
          key={group.date}
          className="result-table-wrapper bg-white dark:bg-slate-800 rounded-xl shadow p-3 mb-4 border border-slate-200 dark:border-slate-700"
        >
          <h3 className="text-center font-bold text-sm bg-yellow-400 text-slate-900 rounded-lg py-1.5 mb-3">
            {formatDateShort(group.date)}
          </h3>
          <ResultGrid rows={group.rows} />
        </div>
      ))}

      <h2 className="flex items-center justify-center gap-2 font-black text-lg uppercase tracking-wide text-slate-900 dark:text-yellow-400 my-6">
        <CalendarClock className="w-5 h-5 text-red-600" />
        Kolkata FF Bazi Time Table
      </h2>
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow p-3 mb-8 border border-slate-200 dark:border-slate-700">
        <table className="w-full text-center text-sm">
          <thead>
            <tr className="bg-yellow-400 text-slate-900">
              <th colSpan={8} className="rounded-t-lg py-2 font-black">Result Time</th>
            </tr>
            <tr>
              {BAZI_TIMES.map((_, i) => (
                <th key={i} className="py-1.5 text-xs font-bold text-slate-700 border-b border-slate-200 dark:border-slate-700">{i + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {BAZI_TIMES.map((t) => (
                <td key={t} className="py-2 font-semibold text-slate-700 dark:text-slate-300">{t}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
