import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Landmark, Loader2, RefreshCw, X } from 'lucide-react';
import { api, auth, citizenAuth, errMsg } from './api.js';
import { useI18n } from './i18n.jsx';
import { ErrorBox } from './components/ui.jsx';

const Ctx = createContext(null);

function useCaptcha() {
  const [c, setC] = useState({ id: '', img: '' });
  const [text, setText] = useState('');
  const refresh = useCallback(async () => {
    setText('');
    try {
      const r = await api.captcha();
      setC({ id: r.id, img: `data:image/svg+xml;utf8,${encodeURIComponent(r.svg)}` });
    } catch {
      setC({ id: '', img: '' });
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { ...c, text, setText, refresh };
}

function CaptchaField({ cap }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-12 flex-1 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
          {cap.img ? <img src={cap.img} alt="Captcha" className="h-full" /> : <Loader2 size={18} className="animate-spin text-slate-400" />}
        </div>
        <button type="button" onClick={cap.refresh} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy">
          <RefreshCw size={15} /> {t('auth.refresh')}
        </button>
      </div>
      <Label htmlFor="captcha-text" required>{t('auth.captcha')}</Label>
      <input id="captcha-text" value={cap.text} onChange={(e) => cap.setText(e.target.value)} autoComplete="off" placeholder={t('auth.captcha')} className={inputCls} />
    </div>
  );
}

const inputCls = 'w-full rounded-lg border border-slate-300 px-3 py-3 text-sm focus:border-civic focus:outline-none focus:ring-2 focus:ring-civic/20';

function Label({ htmlFor, required, children }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700">
      {children}{required && <span className="ml-0.5 text-critical">*</span>}
    </label>
  );
}

function CitizenForm({ onDone }) {
  const { t } = useI18n();
  const cap = useCaptcha();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (!cap.text.trim()) { setError('Enter the captcha shown above.'); return; }
    setBusy(true);
    setError('');
    try {
      const r = await api.requestOtp({ email: email.trim().toLowerCase(), captcha_id: cap.id, captcha: cap.text });
      setDemoOtp(r.demo ? r.demo_otp : '');
      setOtp('');
      setStep('otp');
    } catch (ex) {
      setError(errMsg(ex));
      cap.refresh();
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.verifyOtp(email.trim().toLowerCase(), otp);
      onDone();
    } catch (ex) {
      setError(errMsg(ex));
      setBusy(false);
    }
  };

  if (step === 'otp') {
    return (
      <form onSubmit={verify} className="space-y-4">
        <p className="flex items-center justify-between gap-3 text-sm text-slate-600">
          <span className="truncate">{email.trim().toLowerCase()}</span>
          <button type="button" onClick={() => { setStep('email'); setError(''); cap.refresh(); }} className="shrink-0 font-semibold text-civic hover:underline">{t('auth.change')} / {t('login.resend')}</button>
        </p>
        {demoOtp && (
          <div className="rounded-lg border border-amber-300 bg-pending-50 p-3 text-sm text-amber-900">
            {t('login.demo')}: <span className="ml-1 text-lg font-extrabold tracking-widest tabular-nums">{demoOtp}</span>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="otp-code" required>{t('login.otp')}</Label>
          <input id="otp-code" autoFocus inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className={`${inputCls} text-center text-lg tracking-[0.5em]`} />
        </div>
        <ErrorBox>{error}</ErrorBox>
        <button type="submit" disabled={busy || otp.length !== 6} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3.5 font-bold text-white hover:bg-navy-800 disabled:opacity-60">
          {busy && <Loader2 size={16} className="animate-spin" />} {t('auth.loginBtn')}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={send} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="login-email" required>{t('login.mobile')}</Label>
        <input id="login-email" type="email" autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={inputCls} />
      </div>
      <CaptchaField cap={cap} />
      <ErrorBox>{error}</ErrorBox>
      <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3.5 font-bold text-white hover:bg-navy-800 disabled:opacity-60">
        {busy && <Loader2 size={16} className="animate-spin" />} {t('login.send')}
      </button>
    </form>
  );
}

function AdminForm({ onDone }) {
  const { t } = useI18n();
  const cap = useCaptcha();
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!cap.text.trim()) { setError('Enter the captcha shown above.'); return; }
    setBusy(true);
    setError('');
    try {
      await api.login({ passcode: pass, captcha_id: cap.id, captcha: cap.text });
      onDone();
    } catch (ex) {
      setError(errMsg(ex));
      cap.refresh();
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="admin-pass" required>{t('login.passcode')}</Label>
        <div className="flex overflow-hidden rounded-lg border border-slate-300 focus-within:border-civic focus-within:ring-2 focus-within:ring-civic/20">
          <input id="admin-pass" autoFocus type={show ? 'text' : 'password'} autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full px-3 py-3 text-sm focus:outline-none" />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide passcode' : 'Show passcode'} className="bg-slate-100 px-3.5 text-navy hover:bg-slate-200">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
      <CaptchaField cap={cap} />
      <ErrorBox>{error}</ErrorBox>
      <button type="submit" disabled={busy || !pass} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3.5 font-bold text-white hover:bg-navy-800 disabled:opacity-60">
        {busy && <Loader2 size={16} className="animate-spin" />} {t('auth.loginBtn')}
      </button>
    </form>
  );
}

function AuthModal({ initialTab, onClose, onCitizenDone, onAdminDone }) {
  const { t } = useI18n();
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const tabs = [{ id: 'citizen', label: t('auth.citizen') }, { id: 'admin', label: t('auth.admin') }];

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-navy/60 p-0 backdrop-blur-xs sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={t('login.title')} className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-2xl sm:p-6">
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1 text-slate-500 hover:bg-slate-100"><X size={22} /></button>
        <div className="mb-4 flex items-center gap-2.5 pr-8">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-white"><Landmark size={18} /></span>
          <div className="leading-tight"><p className="font-extrabold text-navy">CityOne</p><p className="text-xs text-slate-500">Unified Civic Portal</p></div>
        </div>
        <div className="mb-5 grid grid-cols-2" role="tablist">
          {tabs.map(({ id, label }) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`border-b-4 pb-2.5 pt-2 text-center font-bold transition-colors ${tab === id ? 'border-civic text-navy' : 'border-transparent text-slate-500 hover:text-navy'}`}>
              {label}
            </button>
          ))}
        </div>
        {tab === 'citizen' ? <CitizenForm onDone={onCitizenDone} /> : <AdminForm onDone={onAdminDone} />}
        <p className="mt-5 text-center text-sm">
          <button onClick={onClose} className="font-semibold text-civic hover:underline">{t('auth.guest')}</button>
        </p>
      </div>
    </div>
  );
}

export function CitizenProvider({ children }) {
  const [citizen, setCitizen] = useState(() => citizenAuth.get());
  const [modal, setModal] = useState(() => {
    try {
      if (!sessionStorage.getItem('bsWelcome') && !citizenAuth.get() && !auth.get()) return { tab: 'citizen' };
    } catch { /* storage blocked */ }
    return null;
  });
  const pending = useRef(null);

  useEffect(() => {
    const on = () => setCitizen(citizenAuth.get());
    window.addEventListener('citizen-auth', on);
    return () => window.removeEventListener('citizen-auth', on);
  }, []);

  const close = useCallback(() => {
    try { sessionStorage.setItem('bsWelcome', '1'); } catch { /* storage blocked */ }
    pending.current = null;
    setModal(null);
  }, []);

  const openLogin = useCallback((cb, tab = 'citizen') => { pending.current = cb || null; setModal({ tab }); }, []);
  const logout = useCallback(() => api.citizenLogout(), []);

  const citizenDone = () => {
    const cb = pending.current;
    close();
    if (cb) setTimeout(cb, 0);
  };

  const value = useMemo(() => ({ citizen, openLogin, logout }), [citizen, openLogin, logout]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {modal && <AuthModal initialTab={modal.tab} onClose={close} onCitizenDone={citizenDone} onAdminDone={close} />}
    </Ctx.Provider>
  );
}

export const useCitizen = () => useContext(Ctx);