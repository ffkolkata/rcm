import type { ResultRow } from '@/lib/supabase';

export function ResultGrid({ rows }: { rows: ResultRow[] }) {
  const cells = Array.from({ length: 8 }, (_, i) => {
    const row = rows.find((r) => r.bazi_number === i + 1);
    return {
      bazi: i + 1,
      patti: row?.declared ? row.patti : '-',
      single: row?.declared ? row.single : '-',
      declared: !!row?.declared,
    };
  });

  return (
    <div className="result-grid grid grid-cols-4 md:grid-cols-8 gap-2">
      {cells.map((cell) => (
        <div
          key={cell.bazi}
          className={`bazi-cell text-center py-3 px-1 rounded-xl border transition-all ${
            cell.declared
              ? 'bg-white dark:bg-slate-800 border-yellow-400/60 shadow-md hover:shadow-lg hover:-translate-y-0.5'
              : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
          }`}
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Bazi {cell.bazi}</div>
          <div className={`patti font-black text-lg leading-tight ${cell.declared ? 'text-slate-900 dark:text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`}>
            {cell.patti}
          </div>
          <div className={`single font-bold text-2xl ${cell.declared ? 'text-red-600' : 'text-slate-300 dark:text-slate-600'}`}>
            {cell.single}
          </div>
        </div>
      ))}
    </div>
  );
}
