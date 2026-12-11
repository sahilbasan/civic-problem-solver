import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Crosshair, KeyRound, Loader2, Lock, MapPin, MessageSquare, Mic, MicOff, Search, Send, Sparkles } from 'lucide-react';
import { api, errMsg } from '../api.js';
import { WARDS } from '../constants.js';
import BelagaviMap from './BelagaviMap.jsx';
import SupportButton from './SupportButton.jsx';
import { ErrorBox, Modal, PhotoInput, PriorityBadge, StatusBadge } from './ui.jsx';
import { addMine, distanceM } from '../utils.js';
import { LANGS, useI18n } from '../i18n.jsx';
import { useCitizen } from '../citizen.jsx';

const EMPTY = { citizen_name: '', mobile: '', ward: '', title: '', description: '', landmark: '', photo: '' };
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

function Field({ label, error, children, hint }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-slate-700">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-critical">{error}</p>}
    </div>
  );
}

const inputCls = (err) => `w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400/20 ${err ? 'border-critical' : 'border-slate-300 focus:border-sky-400'}`;

export default function FileComplaintView({ onTrack }) {
  const { t, lang } = useI18n();
  const { citizen, openLogin } = useCitizen();
  const [form, setForm] = useState(() => ({ ...EMPTY, mobile: citizen?.mobile || '' }));
  const [pin, setPin] = useState(null);
  const [flyTo, setFlyTo] = useState(null);
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(null);
  const [dups, setDups] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceErr, setVoiceErr] = useState('');
  const [speechLang, setSpeechLang] = useState(LANGS.find((l) => l.id === lang).speech);
  const recRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => { setSpeechLang(LANGS.find((l) => l.id === lang).speech); }, [lang]);
  useEffect(() => {
    if (citizen?.mobile) setForm((f) => ({ ...f, mobile: citizen.mobile }));
  }, [citizen]);
  useEffect(() => () => recRef.current?.stop(), []);

  useEffect(() => {
    const text = `${form.title} ${form.description}`.trim();
    if (text.length < 6) { setPreview(null); return undefined; }
    const id = setTimeout(() => {
      api.classify({ title: form.title, description: form.description }).then(setPreview).catch(() => setPreview(null));
    }, 450);
    return () => clearTimeout(id);
  }, [form.title, form.description]);

  useEffect(() => {
    const text = `${form.title} ${form.description}`.trim();
    if (!pin || text.length < 10) { setDups([]); return undefined; }
    const id = setTimeout(() => {
      api.duplicates({ title: form.title, description: form.description, latitude: pin[0], longitude: pin[1] }).then(setDups).catch(() => setDups([]));
    }, 700);
    return () => clearTimeout(id);
  }, [form.title, form.description, pin]);

  if (!citizen) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <div className="blue-beam-box">
          <div className="blue-beam-inner p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-500">
              <Lock size={24} />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Login required to file a complaint
            </h1>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              Verify your 10-digit mobile number with OTP first so your ticket ID and live SMS updates stay linked to your account.
            </p>
            <button
              onClick={() => openLogin(null, 'citizen')}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-600"
            >
              <KeyRound size={16} /> {t('login.title')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const onWard = (e) => {
    const name = e.target.value;
    setForm((f) => ({ ...f, ward: name }));
    const w = WARDS.find((x) => x.name === name);
    if (w) {
      setPin([w.lat, w.lng]);
      setFlyTo({ center: [w.lat, w.lng], zoom: 15 });
    }
  };

  const useMyLocation = () => {
    setLocMsg('');
    if (!navigator.geolocation) { setLocMsg('This browser cannot share its location.'); return; }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = [pos.coords.latitude, pos.coords.longitude];
        setPin(p);
        setFlyTo({ center: p, zoom: 17 });
        const nearest = WARDS.map((w) => ({ w, d: distanceM(p[0], p[1], w.lat, w.lng) })).sort((a, b) => a.d - b.d)[0];
        if (nearest.d < 15000) setForm((f) => (f.ward ? f : { ...f, ward: nearest.w.name }));
        else setLocMsg('You seem to be outside Belagavi. The pin was placed at your location; move it if needed.');
        setLocBusy(false);
      },
      (err) => {
        setLocBusy(false);
        setLocMsg(err.code === 1
          ? 'Location is blocked. Allow location access for this site. On a phone it only works on an https link (not http://192.168...).'
          : 'Could not get your location. Choose a ward or tap the map instead.');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const toggleVoice = () => {
    if (listening) { recRef.current?.stop(); return; }
    setVoiceErr('');
    const rec = new SR();
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      let text = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) if (e.results[i].isFinal) text += `${e.results[i][0].transcript} `;
      if (text) setForm((f) => ({ ...f, description: `${f.description} ${text}`.trim() }));
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setVoiceErr('Microphone is blocked. Allow mic access; on a phone this needs an https link.');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setVoiceErr(`Voice typing error: ${e.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const validate = () => {
    const e = {};
    if (form.citizen_name.trim().length < 2) e.citizen_name = 'Enter your full name.';
    if (!/^\d{10}$/.test(citizen.mobile)) e.mobile = 'Log in with a valid 10-digit mobile number.';
    if (!form.ward) e.ward = 'Select your ward.';
    if (form.title.trim().length < 5) e.title = 'Add a short title (at least 5 characters).';
    if (form.description.trim().length < 15) e.description = 'Describe the problem in at least 15 characters.';
    if (!pin) e.pin = 'Select a ward or click the map to drop a pin.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const data = await api.create({
        citizen_name: form.citizen_name.trim(),
        mobile: citizen.mobile,
        ward: form.ward,
        address: form.landmark.trim() ? `${form.landmark.trim()}, ${form.ward}` : '',
        title: form.title.trim(),
        description: form.description.trim(),
        latitude: pin[0],
        longitude: pin[1],
        before_photo_url: form.photo || null,
      });
      addMine(data.complaint.ticket_code);
      setResult(data);
    } catch (ex) {
      setServerError(errMsg(ex));
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.complaint.ticket_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy your ticket ID:', result.complaint.ticket_code);
    }
  };

  const closeModal = () => {
    setResult(null);
    setForm({ ...EMPTY, mobile: citizen?.mobile || '' });
    setPin(null);
    setPreview(null);
    setDups([]);
    setErrors({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t('file.title')}</h1>
      <p className="mt-1 text-xs text-slate-600 sm:text-sm">{t('file.sub')}</p>

      <form onSubmit={submit} noValidate className="mt-6 grid gap-6 sm:mt-8 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('file.name')} error={errors.citizen_name}>
              <input value={form.citizen_name} onChange={set('citizen_name')} autoComplete="name" className={inputCls(errors.citizen_name)} />
            </Field>
            <Field label={t('file.mobile')} error={errors.mobile} hint="Verified via OTP login">
              <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <span className="px-3 py-2.5 font-mono text-sm text-slate-500">+91</span>
                <input
                  value={citizen.mobile}
                  readOnly
                  className="w-full bg-transparent px-2 py-2.5 font-mono text-sm font-semibold text-slate-700 focus:outline-none"
                />
              </div>
            </Field>
          </div>
          <Field label={t('file.ward')} error={errors.ward} hint={t('file.wardHint')}>
            <select value={form.ward} onChange={onWard} className={inputCls(errors.ward)}>
              <option value="">{t('file.selectWard')}</option>
              {WARDS.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
            </select>
          </Field>
          <Field label={t('file.landmark')}>
            <input value={form.landmark} onChange={set('landmark')} className={inputCls(false)} />
          </Field>
          <Field label={t('file.issueTitle')} error={errors.title}>
            <input value={form.title} onChange={set('title')} className={inputCls(errors.title)} />
          </Field>
          <Field label={t('file.desc')} error={errors.description}>
            <textarea value={form.description} onChange={set('description')} rows={4} className={inputCls(errors.description)} />
            {SR ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" onClick={toggleVoice} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold sm:text-sm ${listening ? 'bg-critical text-white' : 'border border-slate-300 bg-white text-slate-800 hover:bg-sky-50'}`}>
                  {listening ? <MicOff size={16} /> : <Mic size={16} className="text-sky-500" />} {listening ? t('file.listening') : t('file.voice')}
                </button>
                <label className="flex items-center gap-1.5 text-xs text-slate-500">
                  {t('file.speakIn')}
                  <select value={speechLang} onChange={(e) => setSpeechLang(e.target.value)} disabled={listening} className="rounded-lg border border-slate-300 px-2 py-1 text-xs">
                    {LANGS.map((l) => <option key={l.id} value={l.speech}>{l.label}</option>)}
                  </select>
                </label>
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">Voice typing works in Chrome and Edge.</p>
            )}
            {voiceErr && <p className="mt-1 text-xs font-medium text-critical">{voiceErr}</p>}
          </Field>

          <div className="rounded-xl border border-dashed border-sky-300 bg-sky-50/70 p-3.5" aria-live="polite">
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-900"><Sparkles size={16} className="text-sky-500" /> {t('ai.preview')}</p>
            {preview ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-md bg-sky-500 px-2 py-0.5 text-xs font-bold text-white">{t(`cat.${preview.category}`)}</span>
                <PriorityBadge priority={preview.priority} />
                <span className="text-slate-700">{preview.department}</span>
                <span className="font-mono text-xs text-slate-500">| SLA {preview.sla_hours}h</span>
              </div>
            ) : (
              <p className="text-sm text-slate-500">{t('ai.hint')}</p>
            )}
          </div>

          {dups.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-pending-50 p-4" role="status">
              <p className="flex items-center gap-2 font-bold text-amber-900"><AlertTriangle size={18} /> {t('dup.title')}</p>
              <p className="mt-1 text-sm text-amber-900/80">{t('dup.note')}</p>
              <ul className="mt-3 space-y-3">
                {dups.map((d) => (
                  <li key={d.id} className="rounded-xl bg-white p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sky-600">{d.ticket_code}</span>
                      <span className="flex items-center gap-2"><StatusBadge status={d.status} /><span className="text-xs text-slate-500">{d.distance_m} {t('dup.away')}</span></span>
                    </div>
                    <p className="mt-1 font-medium text-slate-800">{d.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{t('support.count', { n: d.upvotes || 0 })}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <SupportButton ticket={d} compact onUpdated={(u) => setDups((list) => list.map((x) => (x.id === u.id ? { ...x, ...u } : x)))} />
                      <button type="button" onClick={() => onTrack(d.ticket_code)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-sky-600 underline">{t('dup.view')}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <PhotoInput label={t('file.photo')} value={form.photo} onChange={(v) => setForm((f) => ({ ...f, photo: v }))} hint="Paste a link or upload a photo of the problem." />
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-bold text-slate-900"><MapPin size={18} className="text-sky-500" /> {t('file.pin')}</p>
              <button type="button" onClick={useMyLocation} disabled={locBusy} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-sky-50 disabled:opacity-60 sm:text-sm">
                {locBusy ? <Loader2 size={15} className="animate-spin" /> : <Crosshair size={15} className="text-sky-500" />} {locBusy ? t('file.locating') : t('file.useLoc')}
              </button>
            </div>
            <BelagaviMap pin={pin} onPick={setPin} flyTo={flyTo} heightClass="h-72 sm:h-80 lg:h-[26rem]" />
            <div className="mt-2 flex items-start justify-between gap-3 text-xs">
              {errors.pin ? <p className="font-medium text-critical">{errors.pin}</p> : <p className="text-slate-500">{t('file.pinHint')}</p>}
              {pin && <span className="shrink-0 font-mono tabular-nums text-slate-500">{pin[0].toFixed(4)}, {pin[1].toFixed(4)}</span>}
            </div>
            {locMsg && <p className="mt-2 text-xs font-medium text-amber-800">{locMsg}</p>}
          </div>
          <ErrorBox>{serverError}</ErrorBox>
          <button type="submit" disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3.5 font-bold text-white shadow-sm hover:bg-sky-600 disabled:opacity-60">
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} {submitting ? t('file.submitting') : t('file.submit')}
          </button>
        </div>
      </form>

      {result && (
        <Modal title="Complaint registered" onClose={closeModal}>
          <div className="text-center">
            <p className="text-sm text-slate-500">Your ticket ID</p>
            <p className="mt-1 font-mono text-3xl font-extrabold tracking-wide text-sky-600">{result.complaint.ticket_code}</p>
            <button onClick={copy} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-sky-50">
              {copied ? <Check size={16} className="text-resolved" /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy ID'}
            </button>
          </div>
          <dl className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Category</dt><dd className="font-semibold">{t(`cat.${result.complaint.category}`)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Department</dt><dd className="text-right font-semibold">{result.complaint.department}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-500">Priority</dt><dd><PriorityBadge priority={result.complaint.priority} /></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Resolution target</dt><dd className="font-semibold">{result.complaint.sla_hours} hours</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Classified by</dt><dd className="font-semibold">{result.classification.source === 'gemini' ? 'Gemini AI' : 'Keyword classifier'}</dd></div>
          </dl>
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <MessageSquare size={16} className="mt-0.5 shrink-0 text-sky-500" />
            {result.complaint.sms_log?.[0]?.mode === 'fast2sms' && result.complaint.sms_log[0].ok ? 'An SMS confirmation was sent to' : 'A (simulated) SMS confirmation was logged for'} +91 {result.complaint.mobile}.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button onClick={() => onTrack(result.complaint.ticket_code)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3 font-bold text-white hover:bg-sky-600">
              <Search size={16} /> {t('hero.track')}
            </button>
            <button onClick={closeModal} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50">File another</button>
          </div>
        </Modal>
      )}
    </div>
  );
}