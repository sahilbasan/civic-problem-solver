import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import HomeView from './components/HomeView.jsx';
import FileComplaintView from './components/FileComplaintView.jsx';
import MyComplaintsView from './components/MyComplaintsView.jsx';
import PublicMapView from './components/PublicMapView.jsx';
import TrackComplaintView from './components/TrackComplaintView.jsx';
import AdminDashboardView from './components/AdminDashboardView.jsx';
import CityAssistant from './components/CityAssistant.jsx';
import { api, auth, errMsg } from './api.js';
import { useCitizen } from './citizen.jsx';

export default function App() {
  const { citizen, openLogin } = useCitizen();
  const [tab, setTab] = useState('home');
  const [track, setTrack] = useState({ code: '', nonce: 0 });
  const [dataKey, setDataKey] = useState(0);
  const [health, setHealth] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const syncAdmin = () => setIsAdmin(Boolean(auth.get()));
    syncAdmin();
    window.addEventListener('admin-auth', syncAdmin);
    return () => window.removeEventListener('admin-auth', syncAdmin);
  }, []);

  useEffect(() => {
    if (tab === 'admin' && !isAdmin) setTab('home');
  }, [tab, isAdmin]);

  const wasAdmin = useRef(isAdmin);
  useEffect(() => {
    if (isAdmin && !wasAdmin.current) {
      setTab('admin');
      window.scrollTo({ top: 0 });
    }
    wasAdmin.current = isAdmin;
  }, [isAdmin]);

  const loadHealth = useCallback(() => api.health().then(setHealth).catch(() => setHealth(null)), []);
  useEffect(() => { loadHealth(); }, [loadHealth]);

  const changeTab = (id) => {
    if (id === 'admin' && !isAdmin) return;
    if (id === 'file' && !citizen) {
      openLogin(() => {
        setTab('file');
        window.scrollTo({ top: 0 });
      }, 'citizen');
      return;
    }
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  const goTrack = (code) => { setTrack({ code, nonce: Date.now() }); changeTab('track'); };

  const resetDemo = async () => {
    if (!window.confirm('Reset all tickets back to the 6 demo complaints? Tickets filed during this demo will be deleted.')) return;
    setResetting(true);
    try {
      await api.reset();
      setDataKey((k) => k + 1);
      setTrack({ code: '', nonce: Date.now() });
      changeTab('home');
      loadHealth();
    } catch (e) {
      window.alert(errMsg(e));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas pb-20 md:pb-0">
      <Navbar tab={tab} onTab={changeTab} isAdmin={isAdmin} />
      <main className="flex-1" key={dataKey}>
        {tab === 'home' && <HomeView onFileComplaint={() => changeTab('file')} onTrack={goTrack} />}
        {tab === 'file' && <FileComplaintView onTrack={goTrack} />}
        {tab === 'mine' && <MyComplaintsView onTrack={goTrack} onFileComplaint={() => changeTab('file')} />}
        {tab === 'map' && <PublicMapView onTrack={goTrack} />}
        {tab === 'track' && <TrackComplaintView key={track.nonce} initialCode={track.code} />}
        {tab === 'admin' && isAdmin && <AdminDashboardView />}
      </main>

      <CityAssistant onNavigate={changeTab} onTrack={goTrack} />

      <footer className="border-t border-slate-200 bg-white text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 text-sm md:flex-row md:items-center">
          <div>
            <p className="font-bold text-navy">CityOne — Unified Civic Portal</p>
            <p className="text-xs text-slate-500">
              {health ? `Data: ${health.database === 'supabase' ? 'Supabase' : 'in-memory demo'} | AI: ${health.ai === 'gemini' ? 'Gemini' : 'keyword classifier'} | SMS: ${health.sms === 'fast2sms' ? 'Fast2SMS' : 'simulated'} | OTP: demo (code on screen)` : 'Server offline - start it with "npm start" in server/'}
            </p>
          </div>
          {isAdmin && <button onClick={resetDemo} disabled={resetting} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 font-semibold text-navy hover:bg-slate-50 disabled:opacity-60">
            <RotateCcw size={15} className={resetting ? 'animate-spin' : ''} /> Reset Demo Data
          </button>}
        </div>
      </footer>
    </div>
  );
}