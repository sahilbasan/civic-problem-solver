import { useCallback, useEffect, useMemo, useState } from 'react';
import { LogOut, Lock, AlertTriangle, CheckCircle2, Clock, FileText, Hourglass, LayoutList, Loader2, Map as MapIcon, Pencil, RefreshCw, Star, Users, RotateCcw } from 'lucide-react';
import { api, auth, errMsg } from '../api.js';
import { DEPARTMENTS, STATUSES, WARDS } from '../constants.js';
import BelagaviMap from './BelagaviMap.jsx';
import { ErrorBox, Modal, PhotoInput, PriorityBadge, SlaTimer, Spinner, StatusBadge } from './ui.jsx';
import { fmtDate, isBreached } from '../utils.js';

const selectCls = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none';

function UpdateModal({ ticket, onClose, onSaved }) {
  const [status, setStatus] = useState(ticket.status);
  const [after, setAfter] = useState(ticket.after_photo_url || '');
  const [remarks, setRemarks] = useState(ticket.officer_remarks || '');
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (status === 'Resolved' && !after) { setError('Attach an after-resolution proof photo to mark this ticket Resolved.'); return; }
    setSaving(true);
    try {
      const updated = await api.update(ticket.id, { status, after_photo_url: after || null, officer_remarks: remarks, notify_citizen: notify });
      onSaved(updated);
    } catch (ex) {
      setError(errMsg(ex));
      setSaving(false);
    }
  };

  return (
    <Modal title={`Update ${ticket.ticket_code}`} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <p className="font-semibold text-navy">{ticket.title}</p>
          <p className="text-slate-500">{ticket.ward} | {ticket.department} | {ticket.upvotes || 0} citizens affected</p>
          {ticket.reopened_count > 0 && ticket.reopen_reason && <p className="mt-2 rounded bg-critical-50 p-2 text-critical">Reopened by citizen: {ticket.reopen_reason}</p>}
        </div>
        <div>
          <span className="mb-1 block text-sm font-semibold text-slate-700">Status</span>
          <div className="flex gap-2" role="radiogroup" aria-label="Status">
            {STATUSES.map((s) => (
              <button type="button" key={s} role="radio" aria-checked={status === s} onClick={() => setStatus(s)} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${status === s ? 'border-navy bg-navy text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <PhotoInput label="After-Resolution Proof Photo" value={after} onChange={setAfter} hint={status === 'Resolved' ? 'Required to mark as Resolved.' : 'Add this when the work is done.'} />
        <div>
          <label htmlFor="remarks" className="mb-1 block text-sm font-semibold text-slate-700">Officer remarks</label>
          <textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} placeholder="What was done, or what is planned?" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none" />
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-0.5 h-4 w-4 accent-navy" />
          <span>Notify the citizen by email ({ticket.email || 'no email on file'})</span>
        </label>
        <ErrorBox>{error}</ErrorBox>
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 font-bold text-white hover:bg-navy-800 disabled:opacity-60">
            {saving && <Loader2 size={16} className="animate-spin" />} Save update
          </button>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminDashboardView() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ward, setWard] = useState('');
  const [dept, setDept] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState('table');
  const [sort, setSort] = useState('newest');
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    try {
      setTickets(await api.list());
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  const filtered = useMemo(() => {
    const rank = { Critical: 3, High: 2, Medium: 1, Low: 0 };
    const list = tickets.filter((t) => (!ward || t.ward === ward) && (!dept || t.department === dept) && (!status || t.status === status));
    if (sort === 'support') list.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
    else if (sort === 'priority') list.sort((a, b) => rank[b.priority] - rank[a.priority] || (b.upvotes || 0) - (a.upvotes || 0));
    return list;
  }, [tickets, ward, dept, status, sort]);

  const kpi = useMemo(() => {
    const c = (s) => tickets.filter((t) => t.status === s).length;
    return { total: tickets.length, pending: c('Classified'), progress: c('In Progress'), resolved: c('Resolved'), breached: tickets.filter(isBreached).length,
      rating: (() => { const r = tickets.filter((t) => t.feedback_rating); return r.length ? (r.reduce((a, t) => a + t.feedback_rating, 0) / r.length).toFixed(1) : '-'; })(),
    };
  }, [tickets]);

  const editing = tickets.find((t) => t.id === editingId) || null;

  const onSaved = (updated) => {
    setTickets((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
    setEditingId(null);
    setToast(`${updated.ticket_code} updated to ${updated.status}.`);
    setTimeout(() => setToast(''), 3500);
  };

  const cards = [
    { label: 'Total Tickets', value: kpi.total, icon: FileText, color: 'text-navy', bg: 'bg-navy-50' },
    { label: 'Pending Review', value: kpi.pending, icon: Hourglass, color: 'text-slate-600', bg: 'bg-slate-100' },
    { label: 'In Progress', value: kpi.progress, icon: Clock, color: 'text-pending', bg: 'bg-pending-50' },
    { label: 'Resolved', value: kpi.resolved, icon: CheckCircle2, color: 'text-resolved', bg: 'bg-resolved-50' },
    { label: 'SLA Breached', value: kpi.breached, icon: AlertTriangle, color: 'text-critical', bg: 'bg-critical-50' },
    { label: 'Citizen Rating', value: kpi.rating, icon: Star, color: 'text-pending', bg: 'bg-pending-50' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">Admin & Officer Dashboard</h1>
          <p className="mt-1 text-slate-600">Review, assign and resolve citizen complaints across Belagavi wards.</p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-navy hover:bg-navy-50"><RefreshCw size={15} /> Refresh</button>
        <button onClick={() => api.logout()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><LogOut size={15} /> Log out</button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {cards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${bg} ${color}`}><Icon size={20} /></span>
            <div><p className={`text-2xl font-extrabold tabular-nums ${color}`}>{value}</p><p className="text-xs text-slate-500">{label}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <select aria-label="Filter by ward" value={ward} onChange={(e) => setWard(e.target.value)} className={selectCls}>
          <option value="">All wards</option>
          {WARDS.map((w) => <option key={w.name}>{w.name}</option>)}
        </select>
        <select aria-label="Filter by department" value={dept} onChange={(e) => setDept(e.target.value)} className={selectCls}>
          <option value="">All BCC departments</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
          <option value="">Status: All</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Sort tickets" value={sort} onChange={(e) => setSort(e.target.value)} className={selectCls}>
          <option value="newest">Sort: Newest</option>
          <option value="support">Sort: Most supported</option>
          <option value="priority">Sort: Priority</option>
        </select>
        {(ward || dept || status) && <button onClick={() => { setWard(''); setDept(''); setStatus(''); }} className="text-sm font-semibold text-navy underline">Clear filters</button>}
        <div className="ml-auto inline-flex overflow-hidden rounded-lg border border-slate-300" role="group" aria-label="View">
          {[{ id: 'table', label: 'Ticket Management', icon: LayoutList }, { id: 'map', label: 'Issue Map', icon: MapIcon }].map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold ${view === id ? 'bg-navy text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>

      {loading ? <Spinner /> : view === 'map' ? (
        <div className="mt-4">
          <BelagaviMap
            heightClass="h-[32rem]"
            showLegend
            markers={filtered.map((t) => ({ id: t.id, lat: t.latitude, lng: t.longitude, category: t.category, title: t.title, ticket_code: t.ticket_code, status: t.status }))}
            onMarkerAction={setEditingId}
          />
          <p className="mt-2 text-sm text-slate-500">Showing {filtered.length} of {tickets.length} tickets. Click a pin for details.</p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-navy-50 text-xs text-navy">
              <tr>
                {['Ticket', 'Issue', 'Ward', 'Department', 'Priority', 'Status', 'SLA', ''].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className={isBreached(t) ? 'bg-critical-50/50' : ''}>
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-navy">{t.ticket_code}<p className="text-xs font-normal text-slate-400">{fmtDate(t.created_at)}</p></td>
                  <td className="max-w-xs px-4 py-3"><p className="font-semibold text-slate-900">{t.title}</p><p className="text-xs text-slate-500">{t.category} | {t.citizen_name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-navy"><Users size={12} /> {t.upvotes || 0} affected</span>
                      {t.feedback_rating && <span className="inline-flex items-center gap-1 font-semibold text-pending"><Star size={12} fill="#D97706" /> {t.feedback_rating}/5</span>}
                      {t.reopened_count > 0 && <span className="inline-flex items-center gap-1 rounded bg-critical-50 px-1.5 py-0.5 font-bold text-critical"><RotateCcw size={11} /> Reopened x{t.reopened_count}</span>}
                    </p></td>
                  <td className="px-4 py-3 text-slate-700">{t.ward}</td>
                  <td className="px-4 py-3 text-slate-700">{t.department}</td>
                  <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="whitespace-nowrap px-4 py-3"><SlaTimer ticket={t} /></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setEditingId(t.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800"><Pencil size={13} /> Update / Resolve</button>
                  </td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500">No tickets match these filters. Clear a filter to see more.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {editing && <UpdateModal ticket={editing} onClose={() => setEditingId(null)} onSaved={onSaved} />}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-[3000] -translate-x-1/2 rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}
