import { useState } from 'react';
import { Check, Loader2, ThumbsUp } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { useCitizen } from '../citizen.jsx';
import { useI18n } from '../i18n.jsx';

export default function SupportButton({ ticket, onUpdated, compact = false }) {
  const { citizen, openLogin } = useCitizen();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (ticket.status === 'Resolved') return null;
  const size = compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';

  if (ticket.supported_by_me || ticket.is_mine) {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-lg bg-resolved-50 font-semibold text-resolved ${size}`}>
        <Check size={14} /> {ticket.is_mine ? t('support.yours') : t('support.done')}
      </span>
    );
  }

  const go = async () => {
    setBusy(true);
    setErr('');
    try {
      onUpdated(await api.support(ticket.id));
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button onClick={() => (citizen ? go() : openLogin(go))} disabled={busy} className={`inline-flex items-center gap-1.5 rounded-lg border border-navy font-semibold text-navy hover:bg-navy-50 disabled:opacity-60 ${size}`}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <ThumbsUp size={14} />} {t('support.btn')}
      </button>
      {err && <span className="text-xs text-critical">{err}</span>}
    </span>
  );
}
