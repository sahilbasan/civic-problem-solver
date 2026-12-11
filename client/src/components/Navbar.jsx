import { ChevronDown, Landmark, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../api.js';
import { LANGS, useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

const NAV_LINKS = [
  { id: 'home', key: 'nav.home' },
  { id: 'file', key: 'nav.file' },
  { id: 'mine', key: 'nav.mine' },
  { id: 'track', key: 'nav.track' },
  { id: 'map', key: 'nav.map' },
];

const mask = (e = '') => {
  const [u = '', d = ''] = e.split('@');
  return `${u.slice(0, 2)}***@${d}`;
};

export default function Navbar({ tab, onTab, isAdmin }) {
  const { t, lang, setLang } = useI18n();
  const { citizen, logout, openLogin } = useCitizen();

  const links = [...NAV_LINKS, ...(isAdmin ? [{ id: 'admin', key: 'nav.admin' }] : [])];

  return (
    <header className="sticky top-0 z-[1200] border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4">
        {/* Left: Civic Emblem + CityOne Unified Civic Portal */}
        <button
          onClick={() => onTab('home')}
          className="flex items-center gap-2.5 py-3 text-left"
          aria-label="CityOne home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-navy">
            <Landmark size={20} strokeWidth={2.2} />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy">CityOne</span>
            <span className="block text-[11px] font-medium text-slate-500">Unified Civic Portal</span>
          </span>
        </button>

        {/* Center: Clean Text Links with Active Blue Bottom Bar */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map(({ id, key }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => onTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-4 text-sm transition-colors ${
                  active ? 'font-bold text-navy' : 'font-medium text-slate-600 hover:text-navy'
                }`}
              >
                {t(key)}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-civic" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Login + Admin + Language Selector */}
        <div className="flex items-center gap-2.5 py-2.5">
          {citizen ? (
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              title={t('login.logout')}
            >
              <UserCheck size={14} className="text-resolved" />
              <span className="hidden sm:inline">{mask(citizen.email)}</span>
              <LogOut size={13} className="text-slate-400" />
            </button>
          ) : (
            <button
              onClick={() => openLogin(() => onTab('mine'), 'citizen')}
              className="rounded-lg bg-navy px-4 py-1.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-navy-800"
            >
              {t('nav.login')}
            </button>
          )}

          {isAdmin ? (
            <button
              onClick={() => api.logout()}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
              title={t('login.logout')}
            >
              <ShieldCheck size={14} /> Admin <LogOut size={12} />
            </button>
          ) : (
            <button
              onClick={() => openLogin(() => onTab('admin'), 'admin')}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              {t('auth.admin')}
            </button>
          )}

          <label className="relative inline-flex items-center pl-1 text-sm font-medium text-slate-600 hover:text-navy">
            <span className="sr-only">Language</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="cursor-pointer appearance-none bg-transparent pr-5 font-semibold focus:outline-none"
            >
              {LANGS.map((l) => (
                <option key={l.id} value={l.id} className="text-slate-900">
                  {l.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-0.5 text-slate-400" />
          </label>
        </div>

        {/* Mobile Navigation Strip */}
        <nav className="flex w-full items-center gap-5 overflow-x-auto border-t border-slate-100 py-2 md:hidden" aria-label="Mobile">
          {links.map(({ id, key }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              className={`shrink-0 text-xs ${tab === id ? 'font-bold text-civic' : 'font-medium text-slate-600'}`}
            >
              {t(key)}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}