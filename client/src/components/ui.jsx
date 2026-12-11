import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Clock, FileText, ImageOff, Loader2, Sparkles, Upload, Wrench, X, Star } from 'lucide-react';
import { STAGES, stageIndex } from '../constants.js';
import { useI18n } from '../i18n.jsx';
import { fileToResizedDataUrl, fmtDuration, useNow } from '../utils.js';

const STATUS_STYLE = {
  Classified: 'bg-slate-100 text-slate-700 ring-slate-300',
  'In Progress': 'bg-pending-50 text-pending ring-amber-300',
  Resolved: 'bg-resolved-50 text-resolved ring-emerald-300',
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status] || STATUS_STYLE.Classified}`}>
      {t('status.' + status)}
    </span>
  );
}

const PRIORITY_STYLE = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-amber-100 text-amber-800',
  High: 'bg-orange-100 text-orange-800',
  Critical: 'bg-critical text-white',
};

export function PriorityBadge({ priority }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${PRIORITY_STYLE[priority] || PRIORITY_STYLE.Medium}`}>{priority}</span>;
}

export function SlaTimer({ ticket, large = false }) {
  const now = useNow(large ? 1000 : 30000);
  const deadline = new Date(ticket.sla_deadline).getTime();
  const size = large ? 'text-lg' : 'text-xs';
  if (ticket.status === 'Resolved') {
    const at = ticket.resolved_at ? new Date(ticket.resolved_at).getTime() : now;
    const ok = at <= deadline;
    return (
      <span className={`inline-flex items-center gap-1 font-semibold ${size} ${ok ? 'text-resolved' : 'text-pending'}`}>
        <CheckCircle2 size={large ? 18 : 14} /> {ok ? 'Resolved within SLA' : 'Resolved after SLA'}
      </span>
    );
  }
  const left = deadline - now;
  const breached = left < 0;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${size} ${breached ? 'text-critical' : 'text-slate-700'}`}>
      {breached ? <AlertTriangle size={large ? 18 : 14} /> : <Clock size={large ? 18 : 14} />}
      {breached ? `SLA breached by ${fmtDuration(left)}` : `${fmtDuration(left)} left`}
    </span>
  );
}

const STAGE_ICONS = [FileText, Sparkles, Wrench, CheckCircle2];

export function Stepper({ status }) {
  const { t } = useI18n();
  const current = stageIndex(status);
  return (
    <ol className="flex w-full items-start">
      {STAGES.map((label, i) => {
        const Icon = STAGE_ICONS[i];
        const done = i < current || (status === 'Resolved' && i === 3);
        const active = i === current && status !== 'Resolved';
        const circle = done ? 'bg-resolved text-white' : active ? 'bg-pending text-white ring-4 ring-amber-100' : 'bg-slate-200 text-slate-500';
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={`absolute right-1/2 top-5 h-1 w-full -translate-y-1/2 ${i <= current ? 'bg-resolved' : 'bg-slate-200'}`} aria-hidden="true" />}
            <span className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${circle}`}>
              <Icon size={18} />
            </span>
            <span className={`mt-2 px-1 text-xs font-semibold sm:text-sm ${done || active ? 'text-navy' : 'text-slate-400'}`}>{t('stage.' + i)}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-navy/60 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h2 className="text-lg font-bold text-navy">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
      <Loader2 className="animate-spin" size={20} /> {label}
    </div>
  );
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-critical-50 px-3 py-2 text-sm text-critical">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" /> <span>{children}</span>
    </div>
  );
}

export function PhotoCard({ title, src, emptyText }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <figure className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <figcaption className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-navy">{title}</figcaption>
      {src && !broken ? (
        <img src={src} alt={title} onError={() => setBroken(true)} className="aspect-[16/10] w-full object-cover" />
      ) : (
        <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 bg-slate-50 text-sm text-slate-400">
          <ImageOff size={28} />
          {broken ? 'Photo could not be loaded' : emptyText}
        </div>
      )}
    </figure>
  );
}

export function PhotoInput({ label, value, onChange, hint }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const isData = value?.startsWith('data:');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      onChange(await fileToResizedDataUrl(file));
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-slate-700">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          value={isData ? '' : value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isData ? 'Uploaded photo attached' : 'Paste an image URL (https://...)'}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none"
        />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-navy-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Upload
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      <ErrorBox>{err}</ErrorBox>
      {value ? (
        <div className="mt-2 flex items-center gap-3">
          <img src={value} alt="Preview" className="h-20 w-28 rounded-lg border border-slate-200 object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
          <button type="button" onClick={() => onChange('')} className="text-sm font-medium text-critical hover:underline">Remove photo</button>
        </div>
      ) : (
        <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400"><Camera size={14} /> No photo attached</p>
      )}
    </div>
  );
}

export function Stars({ value = 0, onChange, size = 24 }) {
  return (
    <div className="inline-flex gap-1" role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        const icon = <Star size={size} fill={on ? '#D97706' : 'none'} className={on ? 'text-pending' : 'text-slate-300'} />;
        return onChange ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="rounded p-0.5 hover:scale-110">{icon}</button>
        ) : (
          <span key={n}>{icon}</span>
        );
      })}
    </div>
  );
}
