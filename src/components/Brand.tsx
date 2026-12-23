import { Crown, Radio } from 'lucide-react';
import { useSettings } from '@/lib/useSettings';

export function Ticker() {
  const settings = useSettings();
  return (
    <div className="bg-slate-900 text-white flex items-stretch overflow-hidden text-sm">
      <span className="live-label flex items-center gap-1.5 bg-red-600 px-3 py-2 font-bold shrink-0">
        LIVE
        <span className="blink-dot" />
      </span>
      <div className="ticker-wrapper flex-1 overflow-hidden flex items-center">
        <div className="ticker-text whitespace-nowrap font-medium px-4">
          <Radio className="inline w-4 h-4 mr-2 -mt-0.5 text-yellow-400" />
          {settings.ticker_text}
        </div>
      </div>
    </div>
  );
}

export function BrandLogo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const settings = useSettings();
  const text = settings.site_name || 'ROYAL CLUB MEMBERS';
  return (
    <div className="flex items-center gap-2">
      <span className="bg-yellow-400 text-slate-900 p-1.5 rounded-lg">
        <Crown className={size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'} />
      </span>
      <div className="leading-tight">
        <div className={`font-black tracking-tight ${size === 'lg' ? 'text-2xl' : 'text-lg'} royal-gold-text`}>
          {text.split(' ')[0]}
        </div>
        <div className={`font-bold tracking-[0.2em] text-red-600 ${size === 'lg' ? 'text-xs' : 'text-[10px]'}`}>
          {text.split(' ').slice(1).join(' ') || 'CLUB MEMBERS'}
        </div>
      </div>
    </div>
  );
}
