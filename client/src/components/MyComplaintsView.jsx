import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, Calendar, FolderOpen, KeyRound, LogOut, MapPin, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { api } from '../api.js';
import { PriorityBadge, SlaTimer, Spinner, StatusBadge, Stepper } from './ui.jsx';
import { addMine, fmtDate, getMine, removeMine } from '../utils.js';
import { useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

function Card({ t, tk, onTrack, onRemove }) {
  return (
    <article className="blue-beam-box transition-transform duration-200 hover:-translate-y-0.5">
      <div className="blue-beam-inner p-5 sm:p-6">
        {/* Top Row: Ticket ID + Title + Priority/Status Pills */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-civic-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-civic">
                {tk.ticket_code}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {t(`cat.${tk.category}`)}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              {tk.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <PriorityBadge priority={tk.priority} />
            <StatusBadge status={tk.status} />
          </div>
        </div>

        {/* Progress Stepper */}
        <div className="my-6 rounded-2xl bg-slate-50/80 px-3 py-5 sm:px-6">
          <Stepper status={tk.status} />
        </div>

        {/* Structured Details Grid */}
        <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-civic shadow-2xs">
              <MapPin size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Ward</p>
              <p className="truncate font-semibold text-slate-800">{tk.ward}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-civic shadow-2xs">
              <Building2 size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Department</p>
              <p className="truncate font-semibold text-slate-800">{tk.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-civic shadow-2xs">
              <Users size={14} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Impact</p>
              <p className="font-semibold text-slate-800">{t('support.count', { n: tk.upvotes || 0 })}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-civic shadow-2xs">
              <Calendar size={14} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Filed On</p>
              <p className="font-semibold text-slate-800">{fmtDate(tk.created_at)}</p>
            </div>
          </div>
        </div>

        {/* Officer Remarks if present */}
        {tk.officer_remarks && (
          <p className="mt-4 rounded-xl border-l-4 border-civic bg-civic-50/70 px-4 py-3 text-sm text-slate-700">
            <span className="font-bold text-navy">{t('track.remarks')}:</span> {tk.officer_remarks}
          </p>
        )}

        {/* Footer: SLA Countdown + Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="rounded-lg bg-slate-50 px-3 py-1.5 font-mono">
            <SlaTimer ticket={tk} />
          </div>

          <div className="flex items-center gap-3">
            {onRemove && (
              <button
                onClick={onRemove}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-critical-50 hover:text-critical"
              >
                <Trash2 size={14} /> {t('mine.remove')}
              </button>
            )}
            <button
              onClick={() => onTrack(tk.ticket_code)}
              className="inline-flex items-center gap-2 rounded-xl bg-civic px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-800"
            >
              {t('mine.details')} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MyComplaintsView({ onTrack, onFileComplaint }) {
  const { t } = useI18n();
  const { citizen, openLogin, logout } = useCitizen();
  const [codes, setCodes] = useState(getMine());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addCode, setAddCode] = useState('');

  const load = useCallback(async () => {
    try {
      if (citizen) {
        const list = await api.mine();
        setItems(list.map((tk) => ({ code: tk.ticket_code, ticket: tk })));
      } else {
        const results = await Promise.allSettled(codes.map((c) => api.get(c)));
        setItems(codes.map((c, i) => ({ code: c, ticket: results[i].status === 'fulfilled' ? results[i].value : null })));
      }
    } catch { /* keep previous list */ }
    setLoading(false);
  }, [citizen, codes]);

  useEffect(() => {
    setLoading(true);
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  const add = (e) => {
    e.preventDefault();
    if (!addCode.trim()) return;
    addMine(addCode);
    setCodes(getMine());
    setAddCode('');
  };
  const remove = (code) => { removeMine(code); setCodes(getMine()); };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{t('mine.title')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('mine.sub')}</p>
        </div>
      </div>

      {/* Sync / Login Status Card */}
      {citizen ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-resolved-50/80 px-5 py-3.5 text-sm">
          <span className="inline-flex items-center gap-2 text-slate-700">
            <ShieldCheck size={17} className="text-resolved" />
            {t('mine.loggedIn')} <strong className="font-bold text-slate-900">{citizen.email}</strong>
          </span>
          <button onClick={logout} className="inline-flex items-center gap-1.5 font-bold text-navy hover:underline">
            <LogOut size={14} /> {t('login.logout')}
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200/80 bg-gradient-to-r from-civic-50/90 to-white p-5 shadow-card">
          <div>
            <p className="font-bold text-slate-900">{t('mine.login')}</p>
            <p className="mt-0.5 text-sm text-slate-600">{t('mine.loginSub')}</p>
          </div>
          <button
            onClick={() => openLogin()}
            className="inline-flex items-center gap-2 rounded-xl bg-civic px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-800"
          >
            <KeyRound size={16} /> {t('login.title')}
          </button>
        </div>
      )}

      {/* Add Ticket Bar */}
      {!citizen && (
        <div className="mt-6">
          <form
            onSubmit={add}
            className="flex max-w-md items-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-card focus-within:border-civic"
          >
            <label htmlFor="add-code" className="sr-only">{t('mine.add')}</label>
            <input
              id="add-code"
              value={addCode}
              onChange={(e) => setAddCode(e.target.value)}
              placeholder={t('mine.add')}
              className="w-full bg-transparent px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-navy-800"
            >
              <Plus size={15} /> Add
            </button>
          </form>
          {codes.length > 0 && <p className="mt-2 text-xs text-slate-500">{t('mine.deviceOnly')}</p>}
        </div>
      )}

      {/* Ticket List */}
      {loading && (citizen || codes.length > 0) ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-card">
          <FolderOpen className="mx-auto text-slate-400" size={38} />
          <p className="mt-3 text-lg font-bold text-slate-900">{t('mine.empty')}</p>
          <p className="mt-1 text-sm text-slate-500">{t('mine.emptySub')}</p>
          <button
            onClick={onFileComplaint}
            className="mt-5 rounded-xl bg-civic px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-blue-800"
          >
            {t('hero.cta')}
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map(({ code, ticket }) =>
            ticket ? (
              <Card key={code} t={t} tk={ticket} onTrack={onTrack} onRemove={citizen ? null : () => remove(code)} />
            ) : (
              <div key={code} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
                <p className="text-sm text-slate-600">
                  <span className="font-mono font-bold text-navy">{code}</span> was not found. It may have been removed.
                </p>
                <button onClick={() => remove(code)} className="text-sm font-semibold text-critical hover:underline">
                  {t('mine.remove')}
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}