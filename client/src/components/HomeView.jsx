import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Building2, Calendar, Check, ClipboardCheck, Clock, FileText, Hourglass, Landmark, ListChecks, MapPin, ShieldCheck, Sparkles, Ticket, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { ErrorBox, PriorityBadge, Spinner, StatusBadge } from './ui.jsx';
import { fmtDate } from '../utils.js';
import { useI18n } from '../i18n.jsx';

const STEP_ICONS = [MapPin, Sparkles, Ticket, ClipboardCheck];
const DAY_MS = 24 * 60 * 60 * 1000;

function CivicHeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg select-none pt-6 lg:pt-2" aria-hidden="true">
      <div className="relative overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-white/95 via-sky-50/60 to-slate-50/90 p-4 shadow-card backdrop-blur-sm">
        <svg viewBox="0 0 520 330" className="h-auto w-full">
          <g stroke="#CBD5E1" strokeWidth="2.5" fill="none" opacity="0.65">
            <path d="M-10,70 Q150,95 270,40 T530,85" />
            <path d="M20,210 Q180,175 310,225 T530,190" />
            <path d="M120,-10 L165,340" />
            <path d="M355,-10 L315,340" />
            <path d="M235,55 L465,155" strokeDasharray="6 6" stroke="#7DD3FC" />
          </g>

          <path d="M148,145 Q245,115 340,145 T435,120" stroke="#38BDF8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="148" cy="145" r="5" fill="#0EA5E9" />
          <circle cx="340" cy="145" r="5" fill="#0EA5E9" />
          <circle cx="435" cy="120" r="6" fill="#10B981" />

          {/* Suvarna Vidhana Soudha / Civic Dome Building */}
          <g transform="translate(36, 148)" stroke="#334155" strokeWidth="1.8" fill="#FFFFFF">
            <rect x="0" y="96" width="230" height="22" rx="2" fill="#E2E8F0" />
            <rect x="10" y="54" width="210" height="42" fill="#FFFFFF" />
            <polygon points="75,54 115,32 155,54" fill="#F1F5F9" />
            <path d="M88,32 Q115,4 142,32 Z" fill="#E0F2FE" />
            <line x1="115" y1="2" x2="115" y2="14" />
            <polygon points="115,2 128,6 115,10" fill="#0EA5E9" stroke="none" />
            {[22, 46, 70, 94, 118, 142, 166, 190].map((x) => (
              <rect key={x} x={x} y="64" width="14" height="24" rx="7" fill="#F0F9FF" />
            ))}
            <rect x="6" y="38" width="24" height="58" fill="#F8FAFC" />
            <rect x="200" y="38" width="24" height="58" fill="#F8FAFC" />
          </g>

          {/* Belagavi Fort Gate */}
          <g transform="translate(292, 162)" stroke="#334155" strokeWidth="1.8" fill="#FFFFFF">
            <rect x="0" y="34" width="180" height="70" fill="#F8FAFC" />
            {[4, 24, 44, 64, 84, 104, 124, 144, 164].map((x) => (
              <rect key={x} x={x} y="24" width="12" height="10" fill="#E2E8F0" />
            ))}
            <path d="M68,104 L68,62 Q90,42 112,62 L112,104 Z" fill="#CBD5E1" />
            <line x1="90" y1="6" x2="90" y2="24" />
            <polygon points="90,6 105,11 90,16" fill="#38BDF8" stroke="none" />
          </g>
        </svg>
      </div>

      {/* Floating Card 1: Live ticket status */}
      <div className="absolute -left-2 top-2 w-44 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-float backdrop-blur-sm sm:left-2">
        <p className="text-[11px] font-bold text-slate-800">Live ticket status</p>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <span className="h-1 flex-1 rounded-full bg-sky-400" />
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <span className="h-1 flex-1 rounded-full bg-slate-200" />
          <span className="h-2 w-2 rounded-full bg-slate-300" />
        </div>
        <div className="mt-2 space-y-1">
          <div className="h-1.5 w-4/5 rounded bg-slate-200" />
          <div className="h-1.5 w-3/5 rounded bg-slate-100" />
        </div>
      </div>

      {/* Floating Card 2: Active response team */}
      <div className="absolute -right-2 -top-1 w-48 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-float backdrop-blur-sm sm:right-2">
        <p className="text-[11px] font-bold text-slate-800">Active response team</p>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 text-[9px] font-bold text-sky-600">PW</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[9px] font-bold text-resolved">SW</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-[9px] font-bold text-pending">KU</span>
          <span className="ml-1 text-[10px] font-semibold text-slate-500">5 BCC Cells</span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded bg-slate-100">
          <div className="h-1.5 w-3/4 rounded bg-sky-400" />
        </div>
      </div>

      {/* Floating Card 3: Resolution Progress */}
      <div className="absolute -right-2 bottom-10 w-44 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-float backdrop-blur-sm sm:right-0">
        <p className="text-[11px] font-bold text-slate-800">Resolution Progress</p>
        <svg viewBox="0 0 120 34" className="mt-1.5 h-8 w-full overflow-visible">
          <path
            d="M2,28 Q24,14 42,20 T84,12 T118,4"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="118" cy="4" r="3" fill="#0EA5E9" />
        </svg>
      </div>
    </div>
  );
}

function SnapshotCard({ x, onTrack, t }) {
  return (
    <button
      onClick={() => onTrack(x.ticket_code)}
      className="group flex w-80 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-sky-300 hover:shadow-float"
    >
      {x.before_photo_url && (
        <div className="relative h-32 w-full overflow-hidden bg-slate-100">
          <img
            src={x.before_photo_url}
            alt={x.title}
            onError={(e) => (e.currentTarget.parentElement.style.display = 'none')}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
            {x.ticket_code}
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          {!x.before_photo_url ? (
            <span className="font-mono text-sm font-bold text-sky-600">{x.ticket_code}</span>
          ) : (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{t(`cat.${x.category}`)}</span>
          )}
          <div className="flex items-center gap-1.5">
            <PriorityBadge priority={x.priority} />
            <StatusBadge status={x.status} />
          </div>
        </div>

        <h3 className="mt-3 line-clamp-1 font-bold text-slate-900 group-hover:text-sky-600">{x.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{x.description}</p>

        <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <p className="flex items-center gap-1.5 truncate"><MapPin size={13} className="shrink-0 text-sky-500" /> {x.ward}</p>
          <p className="flex items-center gap-1.5 truncate"><Building2 size={13} className="shrink-0 text-sky-500" /> {x.department}</p>
          <div className="flex items-center justify-between pt-1">
            <span className="flex items-center gap-1"><ListChecks size={13} /> {fmtDate(x.created_at)}</span>
            {x.upvotes > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-bold text-sky-600">
                <Users size={11} /> {x.upvotes}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function PeriodRow({ title, subtitle, tickets, onTrack, t }) {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Calendar size={17} />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-2xs">
          {tickets.length} {tickets.length === 1 ? 'report' : 'reports'}
        </span>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-4 py-8 text-center text-sm text-slate-400">
          No complaints uploaded in this timeframe yet.
        </div>
      ) : (
        <div className="row-scroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3">
          {tickets.map((x) => (
            <SnapshotCard key={x.id} x={x} onTrack={onTrack} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function HomeView({ onFileComplaint, onTrack }) {
  const { t } = useI18n();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [period, setPeriod] = useState('all');

  // Interactive mouse-trail ripple state
  const [ripples, setRipples] = useState([]);
  const lastRippleRef = useRef(0);

  const handleHeroMouseMove = useCallback((e) => {
    const now = Date.now();
    if (now - lastRippleRef.current < 75) return;
    lastRippleRef.current = now;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = `${now}-${Math.random()}`;

    setRipples((prev) => [...prev.slice(-14), { id, x, y }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 1150);
  }, []);

  const load = useCallback(() => {
    api.list()
      .then((data) => { setTickets(data); setError(''); })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  const kpi = useMemo(() => {
    const now = Date.now();
    const count = (s) => tickets.filter((x) => x.status === s).length;
    const todayCount = tickets.filter((x) => now - new Date(x.created_at).getTime() <= DAY_MS).length;
    const total = tickets.length;
    const resolved = count('Resolved');
    const resRate = total ? Math.round((resolved / total) * 100) : 0;
    return {
      total,
      resolved,
      progress: count('In Progress'),
      pending: count('Classified'),
      todayCount,
      resRate,
    };
  }, [tickets]);

  const grouped = useMemo(() => {
    const now = Date.now();
    const sorted = [...tickets].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const day = [];
    const week = [];
    const month = [];
    for (const item of sorted) {
      const age = now - new Date(item.created_at).getTime();
      if (age <= DAY_MS) day.push(item);
      else if (age <= 7 * DAY_MS) week.push(item);
      else if (age <= 30 * DAY_MS) month.push(item);
    }
    return { day, week, month };
  }, [tickets]);

  const submit = (e) => {
    e.preventDefault();
    if (code.trim()) onTrack(code.trim().toUpperCase());
  };

  const cards = [
    {
      label: t('kpi.total'),
      value: kpi.total,
      sub: `+${kpi.todayCount} updated today`,
      icon: FileText,
      iconColor: 'text-sky-500',
    },
    {
      label: t('kpi.resolved'),
      value: kpi.resolved,
      sub: `${kpi.resRate}% resolution rate`,
      icon: ShieldCheck,
      iconColor: 'text-sky-500',
    },
    {
      label: t('kpi.progress'),
      value: kpi.progress,
      sub: `+${kpi.todayCount} updated today`,
      icon: Clock,
      iconColor: 'text-sky-500',
    },
    {
      label: t('kpi.pending'),
      value: kpi.pending,
      sub: `+${kpi.todayCount} updated today`,
      icon: Hourglass,
      iconColor: 'text-sky-500',
    },
  ];

  const filters = [
    { id: 'all', label: 'All Rows' },
    { id: 'day', label: `Today (${grouped.day.length})` },
    { id: 'week', label: `This Week (${grouped.week.length})` },
    { id: 'month', label: `This Month (${grouped.month.length})` },
  ];

  return (
    <div>
      {/* Hero Section with Soft Light-Blue Center Glow & Clean Masked Rise Typography */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden bg-white pb-16 pt-10 sm:pb-20 sm:pt-14"
      >
        {/* Centered Soft Light-Blue Ambient Blur Shade */}
        <div
          aria-hidden="true"
          className="animate-center-blue-glow pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[740px] max-w-[95vw] rounded-full blur-3xl"
        />

        {/* Mouse-Follow Light-Blue Ripple Rings */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {ripples.map((r) => (
            <span
              key={r.id}
              style={{ left: `${r.x}px`, top: `${r.y}px` }}
              className="hero-ripple"
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-600 shadow-2xs backdrop-blur-xs">
              <Landmark size={13} /> CITYONE • OFFICIAL CITIZEN PORTAL
            </div>

            {/* Clean Masked Rise Headline (Airy Light Blue + Light Sweep) */}
            <h1 className="mt-5 space-y-1.5">
              <span className="relative block overflow-hidden pb-1">
                <span className="animate-mask-rise-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
                  Your voice matters.
                  <span aria-hidden="true" className="hero-light-sweep" />
                </span>
              </span>
              <span className="relative block overflow-hidden pb-1">
                <span className="animate-mask-rise-2 text-2xl font-bold text-sky-500 sm:text-3xl">
                  आपका शहर, आपकी आवाज़
                  <span aria-hidden="true" className="hero-light-sweep hero-light-sweep-delay" />
                </span>
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Report and track civic issues across Belagavi—from potholes and broken streetlights to water leaks and waste management. Fast, transparent, and community-driven.
            </p>

            {/* Primary CTA + Inline Ticket Search Pill (Light Blue Accents) */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                onClick={onFileComplaint}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-sky-600"
              >
                {t('hero.cta')} <ArrowRight size={17} />
              </button>

              <form
                onSubmit={submit}
                className="flex w-full max-w-md items-center rounded-xl border border-slate-200/90 bg-white/95 p-1.5 shadow-card backdrop-blur-xs focus-within:border-sky-400"
              >
                <label htmlFor="hero-track" className="sr-only">{t('hero.trackPh')}</label>
                <input
                  id="hero-track"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t('hero.trackPh')}
                  className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-sky-600"
                  aria-label={t('hero.track')}
                >
                  {t('hero.track')} <ArrowRight size={14} />
                </button>
              </form>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-500">
              <Check size={14} className="text-sky-500" /> End-to-end transparent civic reporting
            </p>
          </div>

          {/* Right Column: Custom Civic Illustration + Floating Status Cards */}
          <div className="lg:col-span-5">
            <CivicHeroIllustration />
          </div>
        </div>

        {/* 4-Card KPI Strip */}
        <div className="relative z-10 mx-auto mt-12 max-w-7xl px-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {cards.map(({ label, value, sub, icon: Icon, iconColor }) => (
              <div
                key={label}
                className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-card backdrop-blur-xs transition-shadow hover:shadow-float"
              >
                <div>
                  <p className="text-3xl font-extrabold tabular-nums text-slate-900">
                    {loading ? '-' : value}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-800">{label}</p>
                  <p className="mt-1 text-xs font-medium text-slate-400">{sub}</p>
                </div>
                <span className={`rounded-lg bg-sky-50 p-2 ${iconColor}`}>
                  <Icon size={20} strokeWidth={2} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row-wise Latest Citizen Uploads (Day / Weekly / Monthly) */}
      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t('snap.title')}</h2>
            <p className="mt-1 text-sm text-slate-500">Live feed of complaints uploaded by citizens, organised by timeframe.</p>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => setPeriod(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${period === f.id ? 'bg-sky-500 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6"><ErrorBox>{error}</ErrorBox></div>

        {loading ? (
          <Spinner />
        ) : (
          <div className="mt-4 space-y-10">
            {(period === 'all' || period === 'day') && (
              <PeriodRow
                title="Today (Last 24 Hours)"
                subtitle="Newly reported issues uploaded today"
                tickets={grouped.day}
                onTrack={onTrack}
                t={t}
              />
            )}
            {(period === 'all' || period === 'week') && (
              <PeriodRow
                title="This Week (Last 7 Days)"
                subtitle="Complaints filed earlier this week"
                tickets={grouped.week}
                onTrack={onTrack}
                t={t}
              />
            )}
            {(period === 'all' || period === 'month') && (
              <PeriodRow
                title="This Month (Last 30 Days)"
                subtitle="Earlier monthly civic reports"
                tickets={grouped.month}
                onTrack={onTrack}
                t={t}
              />
            )}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-2xl font-extrabold text-slate-900">{t('how.title')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <div key={n} className="relative rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-xs font-extrabold text-sky-600">
                    0{n}
                  </span>
                  <span className="text-slate-400"><Icon size={19} /></span>
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{t(`how.${n}.t`)}</h3>
                <p className="mt-1 text-sm text-slate-600">{t(`how.${n}.d`)}</p>
                {i < 3 && <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white p-0.5 text-sky-500 shadow-sm lg:block" size={22} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}