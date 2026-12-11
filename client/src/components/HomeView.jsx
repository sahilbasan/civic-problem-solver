import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Building2, Calendar, Check, ClipboardCheck, Clock, FileText, Hourglass, Landmark, ListChecks, MapPin, ShieldCheck, Sparkles, Ticket, Trash2, Users } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { ErrorBox, PriorityBadge, Spinner, StatusBadge } from './ui.jsx';
import { fmtDate, removeMine } from '../utils.js';
import { useI18n } from '../i18n.jsx';

const STEP_ICONS = [MapPin, Sparkles, Ticket, ClipboardCheck];
const DAY_MS = 24 * 60 * 60 * 1000;

const CITY_QUOTES = [
  'Your voice matters.',
  'Cleaner wards, safer streets.',
  'Report fast. Track live.',
  'Better civic care, together.',
  'Every street deserves attention.',
  'Transparent city governance.',
];

function ScrollReveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`scroll-reveal ${shown ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

function TypewriterQuotes({ quotes = CITY_QUOTES, paused = false, className = '' }) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (paused) return undefined;

    const current = quotes[quoteIdx];
    let delay = deleting ? 32 : 62;

    if (!deleting && charCount === current.length) {
      delay = 1900;
    } else if (deleting && charCount === 0) {
      delay = 280;
    }

    const timer = setTimeout(() => {
      if (!deleting && charCount < current.length) {
        setCharCount((c) => c + 1);
      } else if (!deleting && charCount === current.length) {
        setDeleting(true);
      } else if (deleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setDeleting(false);
        setQuoteIdx((idx) => (idx + 1) % quotes.length);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [charCount, deleting, paused, quoteIdx, quotes]);

  const visibleText = quotes[quoteIdx].slice(0, charCount);

  return (
    <span className={`inline-block min-h-[1.2em] ${className}`}>
      {visibleText}
      {!paused && <span aria-hidden="true" className="typewriter-cursor" />}
    </span>
  );
}

function CivicHeroIllustration({ scrollY = 0 }) {
  const lift = Math.min(scrollY * 0.08, 36);
  const floatCardShift = Math.min(scrollY * 0.04, 18);

  return (
    <div
      style={{ transform: `translate3d(0, -${lift}px, 0)` }}
      className="relative mx-auto w-full max-w-lg select-none px-1 pt-5 transition-transform duration-150 ease-out sm:px-0 lg:pt-2"
      aria-hidden="true"
    >
      <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-white/95 via-sky-50/60 to-slate-50/90 p-3 shadow-card backdrop-blur-sm sm:rounded-3xl sm:p-4">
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

      <div
        style={{ transform: `translate3d(0, -${floatCardShift}px, 0)` }}
        className="absolute left-1 top-1 w-36 rounded-xl border border-slate-200/90 bg-white/95 p-2.5 shadow-float backdrop-blur-sm sm:left-2 sm:top-2 sm:w-44 sm:p-3"
      >
        <p className="text-[10px] font-bold text-slate-800 sm:text-[11px]">Live ticket status</p>
        <div className="mt-1.5 flex items-center gap-1.5 sm:mt-2">
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <span className="h-1 flex-1 rounded-full bg-sky-400" />
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <span className="h-1 flex-1 rounded-full bg-slate-200" />
          <span className="h-2 w-2 rounded-full bg-slate-300" />
        </div>
        <div className="mt-1.5 space-y-1 sm:mt-2">
          <div className="h-1.5 w-4/5 rounded bg-slate-200" />
          <div className="h-1.5 w-3/5 rounded bg-slate-100" />
        </div>
      </div>

      <div
        style={{ transform: `translate3d(0, ${floatCardShift * 0.7}px, 0)` }}
        className="absolute right-1 top-0 w-40 rounded-xl border border-slate-200/90 bg-white/95 p-2.5 shadow-float backdrop-blur-sm sm:-top-1 sm:right-2 sm:w-48 sm:p-3"
      >
        <p className="text-[10px] font-bold text-slate-800 sm:text-[11px]">Active response team</p>
        <div className="mt-1.5 flex items-center gap-1 sm:mt-2 sm:gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-100 text-[8px] font-bold text-sky-600 sm:h-5 sm:w-5 sm:text-[9px]">PW</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[8px] font-bold text-resolved sm:h-5 sm:w-5 sm:text-[9px]">SW</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 text-[8px] font-bold text-pending sm:h-5 sm:w-5 sm:text-[9px]">KU</span>
          <span className="ml-0.5 text-[9px] font-semibold text-slate-500 sm:ml-1 sm:text-[10px]">5 BCC Cells</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full rounded bg-slate-100 sm:mt-2">
          <div className="h-1.5 w-3/4 rounded bg-sky-400" />
        </div>
      </div>

      <div
        style={{ transform: `translate3d(0, -${floatCardShift * 0.8}px, 0)` }}
        className="absolute bottom-5 right-1 w-36 rounded-xl border border-slate-200/90 bg-white/95 p-2.5 shadow-float backdrop-blur-sm sm:bottom-10 sm:right-0 sm:w-44 sm:p-3"
      >
        <p className="text-[10px] font-bold text-slate-800 sm:text-[11px]">Resolution Progress</p>
        <svg viewBox="0 0 120 34" className="mt-1 h-6 w-full overflow-visible sm:mt-1.5 sm:h-8">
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

function SnapshotCard({ x, onTrack, onDelete, t }) {
  return (
    <div className="group relative flex w-[82vw] max-w-80 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-sky-300 hover:shadow-float">
      {x.can_delete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(x);
          }}
          title="Delete complaint"
          aria-label={`Delete ${x.ticket_code}`}
          className="absolute right-2.5 top-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-white/95 text-critical shadow-xs backdrop-blur-xs transition-colors hover:bg-rose-50"
        >
          <Trash2 size={13} />
        </button>
      )}

      <button
        type="button"
        onClick={() => onTrack(x.ticket_code)}
        className="flex flex-1 flex-col text-left active:scale-[0.99]"
      >
        {x.before_photo_url && (
          <div className="relative h-32 w-full overflow-hidden bg-slate-100">
            <img
              src={x.before_photo_url}
              alt={x.title}
              onError={(e) => (e.currentTarget.parentElement.style.display = 'none')}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute left-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 font-mono text-xs font-bold text-white backdrop-blur-sm">
              {x.ticket_code}
            </span>
          </div>
        )}

        <div className={`flex flex-1 flex-col p-4 sm:p-5 ${x.can_delete && !x.before_photo_url ? 'pr-11' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            {!x.before_photo_url ? (
              <span className="font-mono text-xs font-bold text-sky-600 sm:text-sm">{x.ticket_code}</span>
            ) : (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{t(`cat.${x.category}`)}</span>
            )}
            <div className="flex items-center gap-1.5">
              <PriorityBadge priority={x.priority} />
              <StatusBadge status={x.status} />
            </div>
          </div>

          <h3 className="mt-2.5 line-clamp-1 font-bold text-slate-900 group-hover:text-sky-600 sm:mt-3">{x.title}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-slate-600 sm:text-sm">{x.description}</p>

          <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:pt-3.5">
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
    </div>
  );
}

function PeriodRow({ title, subtitle, tickets, onTrack, onDelete, t }) {
  return (
    <ScrollReveal className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 sm:h-9 sm:w-9">
            <Calendar size={16} />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs sm:px-3">
          {tickets.length} {tickets.length === 1 ? 'report' : 'reports'}
        </span>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-4 py-7 text-center text-xs text-slate-400 sm:py-8 sm:text-sm">
          No complaints uploaded in this timeframe yet.
        </div>
      ) : (
        <div className="row-scroll -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 sm:gap-4">
          {tickets.map((x) => (
            <SnapshotCard key={x.id} x={x} onTrack={onTrack} onDelete={onDelete} t={t} />
          ))}
        </div>
      )}
    </ScrollReveal>
  );
}

function HowItWorksSection({ t }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [phase, setPhase] = useState(-1);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) {
      setPhase(-1);
      return undefined;
    }
    setPhase(0);
    const id = setInterval(() => {
      setPhase((p) => (p >= 7 ? 0 : p + 1));
    }, 950);
    return () => clearInterval(id);
  }, [inView]);

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      <ScrollReveal>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{t('how.title')}</h2>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((idx) => {
              const reached = phase >= idx * 2;
              return (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    reached ? 'w-6 bg-sky-500' : 'w-2 bg-slate-200'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      <div className="mt-5 grid gap-5 sm:mt-6 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n, i) => {
          const Icon = STEP_ICONS[i];
          const stepStartPhase = i * 2;
          const arrowPhase = i * 2 + 1;
          const isCurrent = phase === stepStartPhase || phase === arrowPhase || (i === 3 && phase === 7);
          const isDone = phase > stepStartPhase;
          const isArrowTraveling = phase === arrowPhase;

          const wrapperClass = isCurrent
            ? 'blue-beam-box'
            : isDone
              ? 'step-done-box'
              : 'step-idle-box';

          return (
            <ScrollReveal key={n} delay={i * 90} className="relative">
              <div className={`${wrapperClass} h-full transition-all duration-300 ${isCurrent ? '-translate-y-1' : ''}`}>
                <div className="blue-beam-inner flex h-full flex-col p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold transition-colors duration-300 ${
                        isCurrent || isDone
                          ? 'bg-sky-500 text-white shadow-2xs'
                          : 'bg-sky-50 text-sky-600'
                      }`}
                    >
                      {isDone && !isCurrent ? <Check size={15} strokeWidth={2.8} /> : `0${n}`}
                    </span>
                    <span className={`transition-colors duration-300 ${isCurrent || isDone ? 'text-sky-500' : 'text-slate-400'}`}>
                      <Icon size={19} />
                    </span>
                  </div>

                  <h3 className="mt-3.5 font-bold text-slate-900 sm:mt-4">{t(`how.${n}.t`)}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{t(`how.${n}.d`)}</p>
                </div>
              </div>

              {i < 3 && (
                <span
                  aria-hidden="true"
                  className={`absolute -right-3.5 top-1/2 z-20 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-300 lg:flex ${
                    isArrowTraveling
                      ? 'animate-arrow-travel border-sky-400 bg-sky-500 text-white'
                      : isDone
                        ? 'border-sky-300 bg-sky-50 text-sky-600 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-400 shadow-2xs'
                  }`}
                >
                  <ArrowRight size={15} strokeWidth={2.5} />
                </span>
              )}

              {i < 3 && (
                <span
                  aria-hidden="true"
                  className={`mx-auto -mb-3 -mt-2 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 sm:hidden ${
                    isArrowTraveling
                      ? 'scale-110 border-sky-400 bg-sky-500 text-white shadow-sm'
                      : isDone
                        ? 'border-sky-300 bg-sky-50 text-sky-600'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  <ArrowDown size={13} strokeWidth={2.5} />
                </span>
              )}
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}

export default function HomeView({ onFileComplaint, onTrack }) {
  const { t } = useI18n();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [period, setPeriod] = useState('all');
  const [animStopped, setAnimStopped] = useState(false);

  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        setScrollY(y);
        setScrollProgress(Math.min(100, Math.max(0, (y / max) * 100)));
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [ripples, setRipples] = useState([]);
  const lastRippleRef = useRef(0);

  const handleHeroMouseMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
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

  const handleFileClick = () => {
    setAnimStopped(true);
    onFileComplaint();
  };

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

  const handleDelete = async (tk) => {
    if (!window.confirm(`Delete complaint ${tk.ticket_code} ("${tk.title}")?`)) return;
    try {
      await api.remove(tk.id);
      removeMine(tk.ticket_code);
      setTickets((prev) => prev.filter((x) => x.id !== tk.id));
    } catch (e) {
      window.alert(errMsg(e));
    }
  };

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
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[1300] h-[3px] bg-transparent">
        <div
          style={{ width: `${scrollProgress}%` }}
          className="h-full bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 transition-[width] duration-150 ease-out"
        />
      </div>

      <section
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden bg-white pb-10 pt-6 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-14"
      >
        <div
          aria-hidden="true"
          className="animate-center-blue-glow pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[92vw] max-w-[740px] rounded-full blur-3xl sm:h-[440px]"
        />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {ripples.map((r) => (
            <span
              key={r.id}
              style={{ left: `${r.x}px`, top: `${r.y}px` }}
              className="hero-ripple"
            />
          ))}
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-8 px-4 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-600 shadow-2xs backdrop-blur-xs sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[11px]">
              <Landmark size={12} /> CITYONE • OFFICIAL CITIZEN PORTAL
            </div>

            <h1 className="mt-4 space-y-1 sm:mt-5 sm:space-y-1.5">
              <span className="block pb-0.5 sm:pb-1">
                <TypewriterQuotes
                  quotes={CITY_QUOTES}
                  paused={animStopped}
                  className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px]"
                />
              </span>
              <span className="block pb-0.5 text-xl font-bold text-sky-500 sm:pb-1 sm:text-3xl">
                आपका शहर, आपकी आवाज़
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-[17px]">
              Report and track civic issues across Belagavi—from potholes and broken streetlights to water leaks and waste management. Fast, transparent, and community-driven.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3">
              <button
                onClick={handleFileClick}
                className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-sky-600 active:scale-[0.99] sm:w-auto sm:px-6 sm:py-3.5"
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
                  className="w-full min-w-0 bg-transparent px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:px-3 sm:text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-sky-600 sm:gap-1.5 sm:px-4"
                  aria-label={t('hero.track')}
                >
                  {t('hero.track')} <ArrowRight size={14} />
                </button>
              </form>
            </div>

            <p className="mt-3.5 flex items-center gap-2 text-xs font-medium text-slate-500 sm:mt-4">
              <Check size={14} className="shrink-0 text-sky-500" /> End-to-end transparent civic reporting
            </p>
          </div>

          <div className="lg:col-span-5">
            <CivicHeroIllustration scrollY={scrollY} />
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-8 max-w-7xl px-4 sm:mt-12">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {cards.map(({ label, value, sub, icon: Icon, iconColor }, idx) => (
              <ScrollReveal key={label} delay={idx * 80}>
                <div className="flex h-full items-start justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 shadow-card backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-float sm:p-5">
                  <div className="min-w-0">
                    <p className="text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
                      {loading ? '-' : value}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-bold text-slate-800 sm:mt-1 sm:text-sm">{label}</p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400 sm:mt-1 sm:text-xs">{sub}</p>
                  </div>
                  <span className={`shrink-0 rounded-lg bg-sky-50 p-1.5 sm:p-2 ${iconColor}`}>
                    <Icon size={18} strokeWidth={2} />
                  </span>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-8 sm:pt-12">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{t('snap.title')}</h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">Live feed of complaints uploaded by citizens, organised by timeframe.</p>
            </div>
            <div className="flex w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-2xs sm:w-auto sm:gap-1.5">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setPeriod(f.id)}
                  className={`flex-1 shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors sm:flex-initial sm:px-3 ${period === f.id ? 'bg-sky-500 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-5 sm:mt-6"><ErrorBox>{error}</ErrorBox></div>

        {loading ? (
          <Spinner />
        ) : (
          <div className="mt-4 space-y-8 sm:space-y-10">
            {(period === 'all' || period === 'day') && (
              <PeriodRow
                title="Today (Last 24 Hours)"
                subtitle="Newly reported issues uploaded today"
                tickets={grouped.day}
                onTrack={onTrack}
                onDelete={handleDelete}
                t={t}
              />
            )}
            {(period === 'all' || period === 'week') && (
              <PeriodRow
                title="This Week (Last 7 Days)"
                subtitle="Complaints filed earlier this week"
                tickets={grouped.week}
                onTrack={onTrack}
                onDelete={handleDelete}
                t={t}
              />
            )}
            {(period === 'all' || period === 'month') && (
              <PeriodRow
                title="This Month (Last 30 Days)"
                subtitle="Earlier monthly civic reports"
                tickets={grouped.month}
                onTrack={onTrack}
                onDelete={handleDelete}
                t={t}
              />
            )}
          </div>
        )}
      </section>

      <HowItWorksSection t={t} />
    </div>
  );
}