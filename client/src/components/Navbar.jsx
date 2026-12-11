import { ChevronDown, FolderOpen, Home, Landmark, LayoutDashboard, LogOut, Map as MapIcon, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { api } from '../api.js';
import { LANGS, useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

const DESKTOP_LINKS = [
  { id: 'home', key: 'nav.home' },
  { id: 'mine', key: 'nav.mine' },
  { id: 'track', key: 'nav.track' },
  { id: 'map', key: 'nav.map' },
];

const MOBILE_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'mine', label: 'My Tickets', icon: FolderOpen },
  { id: 'track', label: 'Track', icon: Search },
  { id: 'map', label: 'Map', icon: MapIcon },
];

const mask = (m = '') => `${m.slice(0, 2)}XXXXXX${m.slice(-2)}`;

export default function Navbar({ tab, onTab, isAdmin }) {
  const { t, lang, setLang } = useI18n();
  const { citizen, logout, openLogin } = useCitizen();

  const desktopLinks = [...DESKTOP_LINKS, ...(isAdmin ? [{ id: 'admin', key: 'nav.admin' }] : [])];
  const mobileTabs = isAdmin
    ? [...MOBILE_TABS, { id: 'admin', label: 'Admin', icon: LayoutDashboard }]
    : MOBILE_TABS;

  return (
    <>
      <header className="sticky top-0 z-[1200] border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 md:py-0">
          {/* Left: Civic Emblem + CityOne Unified Civic Portal */}
          <button
            onClick={() => onTab('home')}
            className="flex items-center gap-2 text-left md:py-3"
            aria-label="CityOne home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-600 sm:h-9 sm:w-9">
              <Landmark size={18} strokeWidth={2.2} />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">CityOne</span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">Unified Civic Portal</span>
            </span>
          </button>

          {/* Center: Desktop Text Links (without File Complaint) */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {desktopLinks.map(({ id, key }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => onTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-4 text-sm transition-colors ${
                    active ? 'font-bold text-slate-900' : 'font-medium text-slate-600 hover:text-sky-600'
                  }`}
                >
                  {t(key)}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-sky-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Login + Admin + Language Selector */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 md:py-2.5">
            {citizen ? (
              <button
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title={t('login.logout')}
              >
                <UserCheck size={14} className="text-resolved" />
                <span className="hidden sm:inline">+91 {mask(citizen.mobile)}</span>
                <LogOut size={13} className="text-slate-400" />
              </button>
            ) : (
              <button
                onClick={() => openLogin(() => onTab('mine'), 'citizen')}
                className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-sky-600 sm:px-4 sm:text-sm"
              >
                {t('nav.login')}
              </button>
            )}

            {isAdmin ? (
              <button
                onClick={() => api.logout()}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                title={t('login.logout')}
              >
                <ShieldCheck size={14} /> <span className="hidden sm:inline">Admin</span> <LogOut size={12} />
              </button>
            ) : (
              <button
                onClick={() => openLogin(() => onTab('admin'), 'admin')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 sm:px-3.5 sm:text-sm"
              >
                {t('auth.admin')}
              </button>
            )}

            <label className="relative inline-flex items-center pl-0.5 text-xs font-medium text-slate-600 hover:text-slate-900 sm:text-sm">
              <span className="sr-only">Language</span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="cursor-pointer appearance-none bg-transparent pr-4 font-semibold focus:outline-none sm:pr-5"
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id} className="text-slate-900">
                    {l.id === 'en' ? 'EN' : l.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-0 text-slate-400" />
            </label>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Thumb-Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, minmax(0, 1fr))` }}
        className="pb-safe fixed inset-x-0 bottom-0 z-[1200] grid border-t border-slate-200/90 bg-white/95 px-1 pt-1.5 shadow-[0_-4px_20px_-6px_rgba(15,41,66,0.1)] backdrop-blur-md md:hidden"
      >
        {mobileTabs.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 transition-colors ${
                active ? 'text-sky-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              <span className={`text-[10px] ${active ? 'font-extrabold' : 'font-medium'}`}>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}