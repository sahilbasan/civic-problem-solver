import { useCallback, useEffect, useState } from 'react';
import { Building2, Loader2, MapPin, MessageSquare, Phone, RotateCcw, Search, Trash2, UserRound, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import BelagaviMap from './BelagaviMap.jsx';
import FeedbackCard from './FeedbackCard.jsx';
import SupportButton from './SupportButton.jsx';
import { ErrorBox, PhotoCard, PriorityBadge, SlaTimer, StatusBadge, Stepper } from './ui.jsx';
import { fmtDate, removeMine } from '../utils.js';
import { useI18n } from '../i18n.jsx';

export default function TrackComplaintView({ initialCode = '' }) {
  const { t } = useI18n();
  const [code, setCode] = useState(initialCode);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const search = async (value) => {
    const c = value.trim().toUpperCase();
    if (!c) return;
    setLoading(true);
    setError('');
    setTicket(null);
    try {
      setTicket(await api.get(c));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) search(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = useCallback(async () => {
    if (!ticket) return;
    try { setTicket(await api.get(ticket.ticket_code)); } catch { /* keep showing the last data */ }
  }, [ticket]);

  useEffect(() => {
    if (!ticket) return undefined;
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [ticket, refresh]);

  const handleDelete = async () => {
    if (!ticket) return;
    if (!window.confirm(`Permanently delete complaint ${ticket.ticket_code} ("${ticket.title}")?`)) return;
    setDeleting(true);
    try {
      await api.remove(ticket.id);
      removeMine(ticket.ticket_code);
      setTicket(null);
      setCode('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setDeleting(false);
    }
  };

  const onSubmit = (e) => { e.preventDefault(); search(code); };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t('track.title')}</h1>
      <p className="mt-1 text-xs text-slate-600 sm:text-sm">{t('track.sub')}</p>

      <form onSubmit={onSubmit} className="mt-5 flex items-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-card focus-within:border-sky-400 sm:mt-6">
        <label htmlFor="track-code" className="sr-only">Ticket ID</label>
        <input
          id="track-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="BGM-2026-101"
          className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none sm:px-4"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600 disabled:opacity-60 sm:px-6 sm:text-sm"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} {t('track.btn')}
        </button>
      </form>

      <p className="mt-2.5 text-xs text-slate-500">
        {t('track.try')}{' '}
        {['BGM-2026-101', 'BGM-2026-103'].map((c, i) => (
          <span key={c}>
            {i > 0 && ' / '}
            <button onClick={() => { setCode(c); search(c); }} className="font-mono font-bold text-sky-600 hover:underline">{c}</button>
          </span>
        ))}
      </p>

      <div className="mt-6"><ErrorBox>{error}</ErrorBox></div>

      {ticket && (
        <div className="mt-6 space-y-6">
          <section className="blue-beam-box">
            <div className="blue-beam-inner p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-xs font-bold text-sky-600">
                    {ticket.ticket_code}
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-900 sm:text-xl">{ticket.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                  {ticket.can_delete && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/80 px-2.5 py-1 text-xs font-bold text-critical transition-colors hover:bg-rose-100 disabled:opacity-60"
                    >
                      {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Delete
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-slate-50/80 px-2 py-4 sm:mt-6 sm:px-6 sm:py-5">
                <Stepper status={ticket.status} />
              </div>

              {ticket.reopened_count > 0 && ticket.status !== 'Resolved' && (
                <p className="mt-5 flex items-start gap-2 rounded-xl bg-critical-50 p-3 text-sm text-critical">
                  <RotateCcw size={16} className="mt-0.5 shrink-0" /> {t('fb.reopened', { n: ticket.reopened_count })}: {ticket.reopen_reason}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Users size={18} className="text-sky-500" /> {t('support.count', { n: ticket.upvotes || 0 })}
                </p>
                <SupportButton ticket={ticket} onUpdated={setTicket} />
              </div>
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
              <h3 className="font-bold text-slate-900">{t('track.details')}</h3>
              <p className="text-sm leading-relaxed text-slate-700">{ticket.description}</p>
              <dl className="space-y-3 text-sm">
                <div className="flex gap-3"><dt className="mt-0.5 text-sky-500"><MapPin size={16} /></dt><dd><span className="font-semibold text-slate-900">{ticket.ward}</span><br /><span className="text-slate-500">{ticket.address}</span></dd></div>
                <div className="flex gap-3"><dt className="mt-0.5 text-sky-500"><Building2 size={16} /></dt><dd><span className="font-semibold text-slate-900">{ticket.department}</span><br /><span className="text-slate-500">{t(`cat.${ticket.category}`)}</span></dd></div>
                <div className="flex gap-3"><dt className="mt-0.5 text-sky-500"><UserRound size={16} /></dt><dd>{ticket.citizen_name} <span className="text-slate-500">| {fmtDate(ticket.created_at)}</span></dd></div>
                <div className="flex gap-3"><dt className="mt-0.5 text-sky-500"><Phone size={16} /></dt><dd className="font-mono">+91 {ticket.mobile}</dd></div>
              </dl>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">{t('track.sla')} ({ticket.sla_hours}h)</p>
                <div className="mt-1 font-mono"><SlaTimer ticket={ticket} large /></div>
                <p className="mt-1 text-xs text-slate-500">{fmtDate(ticket.sla_deadline)}</p>
              </div>
              {ticket.officer_remarks && (
                <div className="rounded-xl border-l-4 border-sky-500 bg-sky-50/70 p-3.5 text-sm"><span className="font-bold text-slate-900">{t('track.remarks')}:</span> {ticket.officer_remarks}</div>
              )}
            </div>

            <div className="space-y-6">
              <BelagaviMap
                heightClass="h-56"
                zoom={15}
                flyTo={{ center: [ticket.latitude, ticket.longitude], zoom: 15 }}
                markers={[{ id: ticket.id, lat: ticket.latitude, lng: ticket.longitude, category: ticket.category, title: ticket.title, ticket_code: ticket.ticket_code, status: ticket.status }]}
              />
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900"><MessageSquare size={18} className="text-sky-500" /> {t('track.sms')}</h3>
                {ticket.sms_log?.length ? (
                  <ul className="space-y-3">
                    {ticket.sms_log.map((s, i) => (
                      <li key={i} className="rounded-xl bg-slate-50 p-3 text-sm">
                        <p className="text-slate-800">{s.message}</p>
                        <p className="mt-1 text-xs text-slate-500">{fmtDate(s.sent_at)} | {s.mode === 'fast2sms' ? (s.ok ? 'Sent via Fast2SMS' : 'Delivery failed') : 'Simulated'}</p>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-slate-500">-</p>}
              </div>
            </div>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <PhotoCard title={t('track.before')} src={ticket.before_photo_url} emptyText="No photo was attached" />
            <PhotoCard title={t('track.after')} src={ticket.status === 'Resolved' ? ticket.after_photo_url : null} emptyText="Proof photo appears once the issue is resolved" />
          </section>

          <FeedbackCard ticket={ticket} onUpdated={setTicket} onRefresh={refresh} />
        </div>
      )}
    </div>
  );
}