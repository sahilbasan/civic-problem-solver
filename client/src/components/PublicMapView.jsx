import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, ChevronDown, Clock, Flame, ListChecks, MapPin, UserRound, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { CATEGORIES } from '../constants.js';
import BelagaviMap from './BelagaviMap.jsx';
import SupportButton from './SupportButton.jsx';
import { ErrorBox, PriorityBadge, Spinner, StatusBadge } from './ui.jsx';
import { fmtDate } from '../utils.js';
import { useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

export default function PublicMapView({ onTrack }) {
  const { t } = useI18n();
  const { citizen, openLogin } = useCitizen();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const [cats, setCats] = useState(() => new Set(Object.keys(CATEGORIES)));
  const [expandedId, setExpandedId] = useState(null);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    try { setTickets(await api.list()); setError(''); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const shown = useMemo(
    () => tickets.filter((x) => cats.has(x.category) && (showResolved || x.status !== 'Resolved')),
    [tickets, cats, showResolved]
  );
  const top = useMemo(() => [...shown].filter((x) => x.status !== 'Resolved').sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0)).slice(0, 5), [shown]);

  const toggle = (c) => setCats((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  const replace = (u) => setTickets((list) => list.map((x) => (x.id === u.id ? { ...x, ...u } : x)));

  const supportFromMap = (id) => {
    const go = async () => {
      try { replace(await api.support(id)); setToast('Thanks, your support was added.'); } catch (e) { setToast(errMsg(e)); }
      setTimeout(() => setToast(''), 3500);
    };
    if (citizen) go(); else openLogin(go);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t('map.title')}</h1>
      <p className="mt-1 text-xs text-slate-600 sm:text-sm">{t('map.sub')}</p>

      <div className="mt-5 flex flex-wrap items-center gap-2 sm:mt-6">
        {Object.entries(CATEGORIES).map(([name, c]) => {
          const on = cats.has(name);
          return (
            <button
              key={name}
              onClick={() => toggle(name)}
              aria-pressed={on}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                on ? 'border-sky-300 bg-white text-slate-900 shadow-2xs' : 'border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? c.color : '#CBD5E1' }} /> {t(`cat.${name}`)}
            </button>
          );
        })}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="h-4 w-4 accent-sky-500" /> {t('map.showResolved')}
        </label>
      </div>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading ? <Spinner /> : (
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BelagaviMap
              heightClass="h-[24rem] sm:h-[28rem] lg:h-[34rem]"
              showLegend
              markers={shown.map((x) => ({ id: x.id, lat: x.latitude, lng: x.longitude, category: x.category, title: x.title, ticket_code: x.ticket_code, status: x.status, votes: x.upvotes || 0 }))}
              popupActions={(m) => [
                { label: t('map.track'), onClick: () => onTrack(m.ticket_code) },
                ...(m.status !== 'Resolved' ? [{ label: t('support.btn'), onClick: () => supportFromMap(m.id) }] : []),
              ]}
            />
            <p className="mt-2 text-xs font-medium text-slate-500">{shown.length} {t('map.shown')}</p>
          </div>

          <aside className="blue-beam-box">
            <div className="blue-beam-inner p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Flame size={18} className="text-sky-500" /> {t('map.top')}
                </h2>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-600">
                  Top {top.length}
                </span>
              </div>

              <ol className="mt-4 space-y-3.5">
                {top.map((x, i) => {
                  const isOpen = expandedId === x.id;
                  return (
                    <li
                      key={x.id}
                      onClick={() => setExpandedId((prev) => (prev === x.id ? null : x.id))}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isOpen}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setExpandedId((prev) => (prev === x.id ? null : x.id));
                        }
                      }}
                      className={`cursor-pointer rounded-2xl border p-3.5 text-sm transition-all duration-300 ${
                        isOpen
                          ? 'relative overflow-hidden border-sky-300 bg-gradient-to-br from-sky-100/80 via-sky-50/90 to-white/95 shadow-[0_12px_32px_-8px_rgba(56,189,248,0.35)] backdrop-blur-md'
                          : 'border-slate-200/80 bg-slate-50/60 hover:border-sky-300 hover:bg-sky-50/30'
                      }`}
                    >
                      {/* Ambient Light-Blue Blur Glow when expanded */}
                      {isOpen && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-sky-300/40 blur-2xl"
                        />
                      )}

                      <div className="relative z-10 flex items-start gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold shadow-2xs transition-colors ${
                            isOpen ? 'bg-sky-500 text-white' : 'bg-slate-900 text-white'
                          }`}
                        >
                          {i + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-left font-bold leading-snug text-slate-900">
                              {x.title}
                            </p>
                            <ChevronDown
                              size={16}
                              className={`mt-0.5 shrink-0 text-sky-600 transition-transform duration-300 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-slate-500">{x.ward}</p>

                          <div
                            className="mt-2.5 flex flex-wrap items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <StatusBadge status={x.status} />
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-slate-800">
                              <Users size={13} className="text-sky-500" /> {x.upvotes || 0}
                            </span>
                            <SupportButton ticket={x} compact onUpdated={replace} />
                          </div>
                        </div>
                      </div>

                      {/* Smooth Expandable Light-Blue Blur Details Drawer */}
                      <div
                        className={`relative z-10 grid transition-all duration-300 ease-out ${
                          isOpen ? 'mt-3.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="space-y-3 rounded-xl border border-sky-200/80 bg-white/75 p-3.5 backdrop-blur-md">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2">
                              <span className="rounded-md bg-sky-100/90 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700">
                                {x.ticket_code}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  {t(`cat.${x.category}`)}
                                </span>
                                <PriorityBadge priority={x.priority} />
                              </div>
                            </div>

                            {x.before_photo_url && (
                              <div className="overflow-hidden rounded-lg border border-sky-100 bg-slate-100">
                                <img
                                  src={x.before_photo_url}
                                  alt={x.title}
                                  onError={(e) => (e.currentTarget.parentElement.style.display = 'none')}
                                  className="h-28 w-full object-cover"
                                />
                              </div>
                            )}

                            <p className="text-xs leading-relaxed text-slate-700">{x.description}</p>

                            <dl className="space-y-1.5 text-[11px] text-slate-600">
                              <div className="flex items-center gap-1.5">
                                <Building2 size={13} className="shrink-0 text-sky-500" />
                                <span className="truncate font-semibold text-slate-800">{x.department}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <MapPin size={13} className="shrink-0 text-sky-500" />
                                <span className="truncate">{x.address || x.ward}</span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <UserRound size={12} className="text-sky-500" /> {x.citizen_name}
                                </span>
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Clock size={12} className="text-sky-500" /> SLA {x.sla_hours}h
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-slate-400">
                                <ListChecks size={12} /> {fmtDate(x.created_at)}
                              </div>
                            </dl>

                            {x.officer_remarks && (
                              <p className="rounded-lg border-l-2 border-sky-500 bg-sky-50/90 px-2.5 py-2 text-[11px] text-slate-700">
                                <strong className="text-slate-900">{t('track.remarks')}:</strong> {x.officer_remarks}
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onTrack(x.ticket_code);
                              }}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-sky-600"
                            >
                              {t('mine.details')} <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
                {!top.length && <li className="py-6 text-center text-sm text-slate-400">No open issues in selected categories.</li>}
              </ol>
            </div>
          </aside>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-20 left-1/2 z-[3000] -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xl md:bottom-6">{toast}</div>}
    </div>
  );
}