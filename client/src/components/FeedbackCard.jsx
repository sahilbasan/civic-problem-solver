import { useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { useCitizen } from '../citizen.jsx';
import { useI18n } from '../i18n.jsx';
import { ErrorBox, Stars } from './ui.jsx';

export default function FeedbackCard({ ticket, onUpdated, onRefresh }) {
  const { citizen, openLogin } = useCitizen();
  const { t } = useI18n();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (ticket.status !== 'Resolved') return null;

  const wrap = (children) => (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h3 className="mb-3 font-bold text-navy">{t('fb.title')}</h3>
      {children}
    </section>
  );

  if (ticket.feedback_rating) {
    return wrap(
      <div className="space-y-2">
        <Stars value={ticket.feedback_rating} size={22} />
        {ticket.feedback_comment && <p className="text-sm text-slate-700">{ticket.feedback_comment}</p>}
        <p className="text-sm font-medium text-resolved">{t('fb.thanks')}</p>
      </div>
    );
  }

  if (!citizen) {
    return wrap(
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{t('fb.login')}</p>
        <button onClick={() => openLogin(onRefresh)} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-navy-800">{t('login.title')}</button>
      </div>
    );
  }

  if (!ticket.is_mine) return wrap(<p className="text-sm text-slate-500">{t('fb.only')}</p>);

  const submit = async (reopen) => {
    setError('');
    if (!reopen && !rating) { setError('Choose a rating from 1 to 5.'); return; }
    if (reopen && comment.trim().length < 5) { setError('Tell us briefly what is still not fixed (at least 5 characters).'); return; }
    setBusy(true);
    try {
      onUpdated(await api.feedback(ticket.id, { rating, comment, reopen }));
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return wrap(
    <div className="space-y-3">
      <p className="text-sm font-semibold text-slate-700">{t('fb.rate')}</p>
      <Stars value={rating} onChange={setRating} size={30} />
      <div>
        <label htmlFor="fb-comment" className="mb-1 block text-sm text-slate-600">{t('fb.comment')}</label>
        <textarea id="fb-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none" />
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => submit(false)} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-60">
          {busy && <Loader2 size={14} className="animate-spin" />} {t('fb.send')}
        </button>
        <button onClick={() => submit(true)} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-critical px-4 py-2.5 text-sm font-bold text-critical hover:bg-critical-50 disabled:opacity-60">
          <RotateCcw size={14} /> {t('fb.reopen')}
        </button>
      </div>
    </div>
  );
}
