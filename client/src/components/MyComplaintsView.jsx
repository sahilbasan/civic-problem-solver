import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, Calendar, KeyRound, Loader2, Lock, LogOut, MapPin, ShieldCheck, Trash2, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { PriorityBadge, SlaTimer, Spinner, StatusBadge, Stepper } from './ui.jsx';
import { fmtDate, removeMine } from '../utils.js';
import { useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

function Card({ t, tk, onTrack, onDelete, deleting }) {
  return (
    <article className="blue-beam-box transition-transform duration-200 hover:-translate-y-0.5">
      <div className="blue-beam-inner p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-sky-600">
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

        <div className="my-5 rounded-2xl bg-slate-50/80 px-2 py-4 sm:my-6 sm:px-6 sm:py-5">
          <Stepper status={tk.status} />
        </div>

        <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-sky-500 shadow-2xs">
              <MapPin size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Ward</p>
              <p className="truncate font-semibold text-slate-800">{tk.ward}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-sky-500 shadow-2xs">
              <Building2 size={14} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Department</p>
              <p className="truncate font-semibold text-slate-800">{tk.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-sky-500 shadow-2xs">
              <Users size={14} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Impact</p>
              <p className="font-semibold text-slate-800">{t('support.count', { n: tk.upvotes || 0 })}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-sky-500 shadow-2xs">
              <Calendar size={14} />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Filed On</p>
              <p className="font-semibold text-slate-800">{fmtDate(tk.created_at)}</p>
            </div>
          </div>
        </div>

        {tk.officer_remarks && (
          <p className="mt-4 rounded-xl border-l-4 border-sky-500 bg-sky-50/70 px-4 py-3 text-sm text-slate-700">
            <span className="font-bold text-slate-900">{t('track.remarks')}:</span> {tk.officer_remarks}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="rounded-lg bg-slate-50 px-3 py-1.5 font-mono">
            <SlaTimer ticket={tk} />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onDelete(tk)}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs font-bold text-critical transition-colors hover:bg-rose-100 disabled:opacity-60"
            >
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete
            </button>

            <button
              onClick={() => onTrack(tk.ticket_code)}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-sky-600"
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
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    if (!citizen) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      setItems(await api.mine());
    } catch {
      /* keep previous list */
    }
    setLoading(false);
  }, [citizen]);

  useEffect(() => {
    if (!citizen) {
      setItems([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [citizen, load]);

  const handleDelete = async (tk) => {
    if (!window.confirm(`Permanently delete complaint ${tk.ticket_code} ("${tk.title}")?`)) return;
    setDeletingId(tk.id);
    try {
      await api.remove(tk.id);
      removeMine(tk.ticket_code);
      setItems((prev) => prev.filter((x) => x.id !== tk.id));
    } catch (e) {
      window.alert(errMsg(e));
    } finally {
      setDeletingId(null);
    }
  };

  if (!citizen) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <div className="blue-beam-box">
          <div className="blue-beam-inner p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
              <Lock size={24} />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {t('mine.login')}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              {t('mine.loginSub')}
            </p>
            <button
              onClick={() => openLogin()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-600"
            >
              <KeyRound size={16} /> {t('login.title')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t('mine.title')}</h1>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">{t('mine.sub')}</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-resolved-50/80 px-4 py-3 text-sm sm:mt-6 sm:px-5 sm:py-3.5">
        <span className="inline-flex items-center gap-2 text-slate-700">
          <ShieldCheck size={17} className="text-resolved" />
          {t('mine.loggedIn')} <strong className="font-mono font-bold text-slate-900">+91 {citizen.mobile}</strong>
        </span>
        <button onClick={logout} className="inline-flex items-center gap-1.5 font-bold text-slate-800 hover:underline">
          <LogOut size={14} /> {t('login.logout')}
        </button>
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-card sm:p-12">
          <p className="text-lg font-bold text-slate-900">{t('mine.empty')}</p>
          <p className="mt-1 text-sm text-slate-500">{t('mine.emptySub')}</p>
          <button
            onClick={onFileComplaint}
            className="mt-5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-sky-600"
          >
            {t('hero.cta')}
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map((ticket) => (
            <Card
              key={ticket.ticket_code}
              t={t}
              tk={ticket}
              onTrack={onTrack}
              onDelete={handleDelete}
              deleting={deletingId === ticket.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}