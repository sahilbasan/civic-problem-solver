import { useCallback, useEffect, useMemo, useState } from 'react';
import { Flame, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { CATEGORIES } from '../constants.js';
import BelagaviMap from './BelagaviMap.jsx';
import SupportButton from './SupportButton.jsx';
import { ErrorBox, Spinner, StatusBadge } from './ui.jsx';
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
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{t('map.title')}</h1>
      <p className="mt-1 text-sm text-slate-600">{t('map.sub')}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {Object.entries(CATEGORIES).map(([name, c]) => {
          const on = cats.has(name);
          return (
            <button
              key={name}
              onClick={() => toggle(name)}
              aria-pressed={on}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                on ? 'border-civic/40 bg-white text-navy shadow-2xs' : 'border-slate-200 bg-slate-100 text-slate-400'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? c.color : '#CBD5E1' }} /> {t(`cat.${name}`)}
            </button>
          );
        })}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="h-4 w-4 accent-civic" /> {t('map.showResolved')}
        </label>
      </div>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      {loading ? <Spinner /> : (
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BelagaviMap
              heightClass="h-[28rem] lg:h-[34rem]"
              showLegend
              markers={shown.map((x) => ({ id: x.id, lat: x.latitude, lng: x.longitude, category: x.category, title: x.title, ticket_code: x.ticket_code, status: x.status, votes: x.upvotes || 0 }))}
              popupActions={(m) => [
                { label: t('map.track'), onClick: () => onTrack(m.ticket_code) },
                ...(m.status !== 'Resolved' ? [{ label: t('support.btn'), onClick: () => supportFromMap(m.id) }] : []),
              ]}
            />
            <p className="mt-2 text-xs font-medium text-slate-500">{shown.length} {t('map.shown')}</p>
          </div>

          {/* Most Supported Open Issues Card with Orbiting Light Blue Beam Border */}
          <aside className="blue-beam-box">
            <div className="blue-beam-inner p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Flame size={18} className="text-civic" /> {t('map.top')}
                </h2>
                <span className="rounded-full bg-civic-50 px-2.5 py-0.5 text-[11px] font-bold text-civic">
                  Top {top.length}
                </span>
              </div>

              <ol className="mt-4 space-y-4">
                {top.map((x, i) => (
                  <li key={x.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-sm transition-colors hover:border-civic/25 hover:bg-white">
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy font-mono text-xs font-bold text-white shadow-2xs">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <button onClick={() => onTrack(x.ticket_code)} className="text-left font-bold leading-snug text-slate-900 hover:text-civic hover:underline">
                          {x.title}
                        </button>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">{x.ward}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StatusBadge status={x.status} />
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-navy">
                            <Users size={13} className="text-civic" /> {x.upvotes || 0}
                          </span>
                          <SupportButton ticket={x} compact onUpdated={replace} />
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
                {!top.length && <li className="py-6 text-center text-sm text-slate-400">No open issues in selected categories.</li>}
              </ol>
            </div>
          </aside>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-[3000] -translate-x-1/2 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}