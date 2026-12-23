import { Crown, RefreshCw, Volume2, VolumeX, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSettings } from '@/lib/useSettings';

const NAV_ITEMS = [
  { label: 'HOME', href: '#/' },
  { label: 'TIPS', href: '#/tips' },
  { label: 'RATES', href: '#/rates' },
  { label: 'MEMBERS', href: '#/dashboard' },
  { label: 'ADMIN', href: '#/admin' },
];

export function Header() {
  const settings = useSettings();
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [sound, setSound] = useState(() => localStorage.getItem('sound') !== 'off');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <header className="sticky top-0 z-40 app-header shadow-lg">
      <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
        <a href="#/" className="flex items-center gap-2">
          <span className="bg-yellow-400 text-slate-900 p-1.5 rounded-lg">
            <Crown className="w-6 h-6" />
          </span>
          <div className="leading-tight">
            <div className="font-black tracking-tight text-lg royal-gold-text">
              {(settings.site_name || 'ROYAL CLUB').split(' ')[0]}
            </div>
            <div className="font-bold tracking-[0.2em] text-red-500 text-[10px]">
              {settings.site_name.split(' ').slice(1).join(' ') || 'MEMBERS'}
            </div>
          </div>
        </a>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setSound(!sound); localStorage.setItem('sound', sound ? 'off' : 'on'); }}
            className="p-2 rounded-lg hover:bg-white/10 text-slate-300 transition"
            aria-label="Toggle sound"
          >
            {sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setDark(!dark)}
            className="p-2 rounded-lg hover:bg-white/10 text-slate-300 transition"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </div>
      <nav className="bg-slate-800 border-t border-white/5">
        <div className="max-w-5xl mx-auto flex">
          {NAV_ITEMS.map((item) => {
            const active = window.location.hash === item.href ||
              (item.href === '#/' && !window.location.hash) ||
              (item.label === 'MEMBERS' && (window.location.hash.startsWith('#/dashboard') || window.location.hash.startsWith('#/login') || window.location.hash.startsWith('#/register')));
            return (
              <a
                key={item.label}
                href={item.href}
                className={`nav-btn flex-1 text-center px-4 py-2.5 text-xs font-bold tracking-wider transition ${
                  active ? 'bg-yellow-400 text-slate-900' : 'text-slate-300 hover:bg-white/5 hover:text-yellow-400'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

export function RefreshButton() {
  return (
    <div className="flex justify-center my-4">
      <button
        onClick={() => window.location.reload()}
        className="btn-primary inline-flex items-center gap-2 px-8 py-3 rounded-xl font-bold"
      >
        <RefreshCw className="w-4 h-4" />
        Refresh Karo
      </button>
    </div>
  );
}
