import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import nodemailer from 'nodemailer';
import { checkCaptcha, makeCaptcha } from './captcha.js';

const PORT = process.env.PORT || 5000;
const HOUR = 3600_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ───────────────────────── Domain data ───────────────────────── */
const WARDS = {
  'Ward 14 - Tilakwadi': [15.8342, 74.5048],
  'Ward 22 - Shahapur': [15.8445, 74.5162],
  'Ward 08 - Camp': [15.8548, 74.5015],
  'Ward 31 - Sadashiv Nagar': [15.8665, 74.512],
  'Ward 42 - Vadgaon': [15.8295, 74.521],
  'Ward 19 - Angol': [15.822, 74.5025],
  'Ward 05 - Rani Channamma Circle': [15.8598, 74.5138],
  'Ward 48 - Udyambag': [15.818, 74.4925],
};

const CATEGORY_MAP = {
  Potholes: { department: 'Engineering & PWD Cell', sla_hours: 72 },
  Garbage: { department: 'Solid Waste Management', sla_hours: 24 },
  'Water Leak': { department: 'KUWSDB Water Supply', sla_hours: 48 },
  Streetlight: { department: 'Electrical Wing (BCC/HESCOM)', sla_hours: 36 },
  Drainage: { department: 'Underground Drainage (UGD) Cell', sla_hours: 48 },
};
const CATEGORIES = Object.keys(CATEGORY_MAP);
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Classified', 'In Progress', 'Resolved'];

/* ───────────────────────── AI classification ───────────────────────── */
const KEYWORDS = {
  Potholes: ['pothole', 'road', 'crater', 'asphalt', 'tarmac', 'cave-in', 'cave in', 'caved', 'bumpy', 'footpath', 'speed breaker'],
  Garbage: ['garbage', 'trash', 'waste', 'dump', 'dustbin', 'litter', 'rubbish', 'stink', 'smell', 'landfill', 'collection vehicle', 'bin'],
  'Water Leak': ['water', 'leak', 'pipeline', 'pipe', 'burst', 'tap', 'supply', 'kuwsdb', 'tanker', 'valve'],
  Streetlight: ['streetlight', 'street light', 'lamp', 'light pole', 'bulb', 'dark', 'electric pole', 'hescom', 'led', 'lights'],
  Drainage: ['drain', 'sewage', 'sewer', 'gutter', 'manhole', 'overflow', 'ugd', 'clog', 'stagnant', 'waterlogging', 'water logging', 'flood'],
};
const CRITICAL_WORDS = ['accident', 'injur', 'danger', 'electrocut', 'live wire', 'sparking', 'open manhole', 'collapse', 'cave-in', 'cave in', 'death', 'fire', 'flood', 'health risk', 'hospital'];
const HIGH_WORDS = ['overflow', 'sewage', 'blocked', 'no water', 'mosquito', 'disease', 'children', 'school', 'elderly', 'main road', 'week', 'days', 'deep', 'night'];
const LOW_WORDS = ['minor', 'small', 'cosmetic', 'suggestion', 'request', 'repaint'];

const includesAny = (text, list) => list.some((w) => text.includes(w));

function keywordClassify(title = '', description = '') {
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    let score = 0;
    for (const w of words) {
      if (t.includes(w)) score += 2;
      if (d.includes(w)) score += 1;
    }
    if (score > bestScore) { best = cat; bestScore = score; }
  }
  const text = `${t} ${d}`;
  let priority = 'Medium';
  if (includesAny(text, CRITICAL_WORDS)) priority = 'Critical';
  else if (includesAny(text, HIGH_WORDS)) priority = 'High';
  else if (includesAny(text, LOW_WORDS)) priority = 'Low';
  return {
    category: best || 'Garbage',
    priority,
    reason: best ? 'Matched civic keywords in the complaint text.' : 'No clear keywords found; defaulted to Garbage.',
    source: 'keyword',
    matched: !!best,
  };
}

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

async function geminiClassify(title, description) {
  const prompt = `You triage citizen complaints for Belagavi City Corporation, Karnataka, India.
Pick exactly one category from: ${CATEGORIES.join(', ')}.
Pick a priority from: ${PRIORITIES.join(', ')} (Critical = risk to life, health or safety; High = serious daily disruption; Medium = normal; Low = minor/cosmetic).
Reply with JSON only: {"category": "...", "priority": "...", "reason": "<max 20 words>"}

Title: ${title}
Description: ${description}`;
  const call = ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    contents: prompt,
    config: { responseMimeType: 'application/json', temperature: 0.1 },
  });
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('Gemini timeout')), 9000));
  const res = await Promise.race([call, timeout]);
  const parsed = JSON.parse(res.text);
  if (!CATEGORIES.includes(parsed.category) || !PRIORITIES.includes(parsed.priority)) {
    throw new Error('Gemini returned an unknown category/priority');
  }
  return { category: parsed.category, priority: parsed.priority, reason: String(parsed.reason || '').slice(0, 200), source: 'gemini' };
}

async function classifyComplaint(title, description, { useAI = true } = {}) {
  let base;
  if (useAI && ai) {
    try {
      base = await geminiClassify(title, description);
    } catch (err) {
      console.warn('[AI] Gemini failed, using keyword fallback:', err.message);
    }
  }
  if (!base) base = keywordClassify(title, description);
  const { department, sla_hours } = CATEGORY_MAP[base.category];
  return { ...base, department, sla_hours };
}

/* ───────────────────────── SMS helper ───────────────────────── */
async function sendSms(mobile, message) {
  const entry = { to: mobile, message, sent_at: new Date().toISOString(), mode: 'simulated', ok: true };
  console.log(`[SMS -> +91${mobile}] ${message}`);
  if (process.env.FAST2SMS_API_KEY) {
    entry.mode = 'fast2sms';
    try {
      const r = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: { authorization: process.env.FAST2SMS_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ route: 'q', message, language: 'english', flash: 0, numbers: mobile }),
      });
      const j = await r.json();
      entry.ok = j.return === true;
      if (!entry.ok) entry.error = Array.isArray(j.message) ? j.message.join(' ') : String(j.message || 'Fast2SMS rejected the request');
    } catch (err) {
      entry.ok = false;
      entry.error = err.message;
    }
  }
  return entry;
}

/* ───────────────────────── Email (SMTP via nodemailer) ───────────────────────── */
// Set SMTP_HOST, SMTP_USER, SMTP_PASS (e.g. Gmail + an app password) to send real emails.
// Without them the app runs in demo mode: emails are only logged and login codes are shown on screen.
const emailOn = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
let mailer = null;
function getMailer() {
  if (!mailer) {
    const port = Number(process.env.SMTP_PORT || 465);
    mailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return mailer;
}

async function sendEmail(to, subject, text) {
  const entry = { to, message: text, sent_at: new Date().toISOString(), mode: 'simulated', ok: true };
  if (!emailOn()) {
    console.log(`[EMAIL -> ${to}] ${subject}: ${text}`);
    return entry;
  }
  entry.mode = 'email';
  try {
    await getMailer().sendMail({ from: process.env.SMTP_FROM || `Belagavi Seva <${process.env.SMTP_USER}>`, to, subject, text });
  } catch (err) {
    entry.ok = false;
    entry.error = err.message;
    console.warn('[EMAIL] delivery failed:', err.message);
  }
  return entry;
}

// Tell the citizen about a ticket update: email, plus an SMS if a mobile number is on file and Fast2SMS is configured.
async function notify(row, subject, message) {
  const entries = [];
  if (row.email) entries.push(await sendEmail(row.email, `Belagavi Seva: ${subject}`, message));
  if (row.mobile && process.env.FAST2SMS_API_KEY) entries.push(await sendSms(row.mobile, message));
  return entries;
}

/* ───────────────────────── Seed data ───────────────────────── */
const SEED = [
  { n: 101, name: 'Ramesh Patil', mobile: '9845012301', ward: 'Ward 14 - Tilakwadi', landmark: 'Near Tilakwadi Railway Gate', title: 'Deep pothole near Tilakwadi railway gate', desc: 'A deep pothole has formed right before the railway gate. Two-wheelers are skidding and traffic piles up every evening.', category: 'Potholes', priority: 'High', status: 'In Progress', ageH: 30, lat: 15.8338, lng: 74.5041, remarks: 'Material arrived, patchwork scheduled.' },
  { n: 102, name: 'Savita Kulkarni', mobile: '9731144502', ward: 'Ward 22 - Shahapur', landmark: 'Shahapur Market Road', title: 'Garbage not collected for 3 days near Shahapur market', desc: 'Garbage bins are overflowing near the vegetable market and the smell is spreading. The collection vehicle has not come for three days.', category: 'Garbage', priority: 'High', status: 'Classified', ageH: 30, lat: 15.8451, lng: 74.517 },
  { n: 103, name: 'Imran Shaikh', mobile: '9900233703', ward: 'Ward 08 - Camp', landmark: 'Camp Main Road', title: 'Water pipeline leaking on Camp main road', desc: 'Drinking water has been leaking from the pipeline joint since morning and is flooding the road edge.', category: 'Water Leak', priority: 'Medium', status: 'Resolved', ageH: 60, resolveAfterH: 20, lat: 15.8552, lng: 74.5009, remarks: 'Pipeline joint replaced by KUWSDB crew; supply restored.' },
  { n: 104, name: 'Anita Deshpande', mobile: '9449055604', ward: 'Ward 31 - Sadashiv Nagar', landmark: '3rd Cross', title: 'Streetlights not working on 3rd Cross, Sadashiv Nagar', desc: 'Four streetlights on the 3rd Cross have been off for a week. The lane is completely dark after 7 pm.', category: 'Streetlight', priority: 'Medium', status: 'Classified', ageH: 10, lat: 15.8671, lng: 74.5115 },
  { n: 105, name: 'Vinayak More', mobile: '9886066805', ward: 'Ward 48 - Udyambag', landmark: 'Udyambag Industrial Estate Road', title: 'Sewage overflowing onto road near Udyambag industrial estate', desc: 'The underground drainage is blocked and sewage is flowing across the road. Workers and school children have to walk through it. Health risk.', category: 'Drainage', priority: 'Critical', status: 'In Progress', ageH: 20, lat: 15.8176, lng: 74.4931, remarks: 'UGD jetting machine deployed.' },
  { n: 106, name: 'Pooja Naik', mobile: '9741177006', ward: 'Ward 05 - Rani Channamma Circle', landmark: 'Near Bus Stop', title: 'Road cave-in near Rani Channamma Circle bus stop', desc: 'A section of the road has caved in near the bus stop. It is dangerous for buses and pedestrians, especially at night.', category: 'Potholes', priority: 'Critical', status: 'Classified', ageH: 5, lat: 15.8601, lng: 74.5142 },
];

const iso = (ms) => new Date(ms).toISOString();
const placeholder = (text, bg = '0F2942') => `https://placehold.co/640x400/${bg}/FFFFFF?text=${encodeURIComponent(text)}`;

function buildSeed() {
  const now = Date.now();
  return SEED.map((s) => {
    const created = now - s.ageH * HOUR;
    const { department, sla_hours } = CATEGORY_MAP[s.category];
    const code = `BGM-2026-${s.n}`;
    const email = `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`;
    const sms = [{ to: email, message: `Belagavi Seva: Complaint ${code} registered and assigned to ${department}.`, sent_at: iso(created), mode: 'simulated', ok: true }];
    if (s.status === 'In Progress') sms.push({ to: email, message: `Belagavi Seva: Work has started on complaint ${code}.`, sent_at: iso(created + 4 * HOUR), mode: 'simulated', ok: true });
    if (s.status === 'Resolved') sms.push({ to: email, message: `Belagavi Seva: Complaint ${code} has been resolved. Thank you for helping Belagavi.`, sent_at: iso(created + 20 * HOUR), mode: 'simulated', ok: true });
    const label = s.category === 'Water Leak' ? 'Leak' : s.category;
    return {
      ticket_code: code,
      citizen_name: s.name,
      mobile: s.mobile,
      email,
      ward: s.ward,
      address: `${s.landmark}, ${s.ward}`,
      title: s.title,
      description: s.desc,
      category: s.category,
      department,
      priority: s.priority,
      status: s.status,
      latitude: s.lat,
      longitude: s.lng,
      before_photo_url: placeholder(`${label} - Before`),
      after_photo_url: s.status === 'Resolved' ? placeholder(`${label} - Fixed`, '059669') : null,
      officer_remarks: s.remarks || null,
      sla_hours,
      sla_deadline: iso(created + sla_hours * HOUR),
      resolved_at: s.status === 'Resolved' ? iso(created + s.resolveAfterH * HOUR) : null,
      sms_log: sms,
      upvotes: { 101: 14, 102: 9, 103: 3, 104: 5, 105: 22, 106: 11 }[s.n] || 0,
      upvoters: [],
      feedback_rating: null,
      feedback_comment: null,
      feedback_at: null,
      reopened_count: 0,
      reopen_reason: null,
      created_at: iso(created),
      updated_at: iso(s.status === 'Classified' ? created : created + 4 * HOUR),
    };
  });
}

/* ───────────────────────── Storage (Supabase or in-memory) ───────────────────────── */
let supabase = null;
let usingSupabase = false;
let memory = buildSeed().map((r) => ({ id: crypto.randomUUID(), ...r }));

async function initStore() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
  if (!url || !key) {
    console.log('[DB] No Supabase keys found -> using in-memory demo database.');
    return;
  }
  supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await supabase.from('complaints').select('id,upvotes,upvoters,feedback_rating,reopened_count,email').limit(1);
  if (error) {
    console.warn(`[DB] Supabase check failed (${error.message}). Run supabase/schema_and_seed.sql (new project) or supabase/migration_v2.sql then supabase/migration_v3_email.sql (existing table). Falling back to in-memory.`);
    supabase = null;
    return;
  }
  usingSupabase = true;
  console.log('[DB] Connected to Supabase.');
}

const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

const store = {
  async list() {
    if (usingSupabase) {
      const { data, error } = await supabase.from('complaints').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
    return [...memory].sort(byNewest);
  },
  async find(key) {
    const k = String(key).trim();
    const column = UUID_RE.test(k) ? 'id' : 'ticket_code';
    const value = column === 'id' ? k : k.toUpperCase();
    if (usingSupabase) {
      const { data, error } = await supabase.from('complaints').select('*').eq(column, value).maybeSingle();
      if (error) throw error;
      return data;
    }
    return memory.find((r) => r[column] === value) || null;
  },
  async nextTicketCode() {
    const all = await this.list();
    const max = all.reduce((m, r) => Math.max(m, parseInt(r.ticket_code.split('-')[2], 10) || 0), 100);
    return `BGM-2026-${String(max + 1).padStart(3, '0')}`;
  },
  async insert(row) {
    if (usingSupabase) {
      const { data, error } = await supabase.from('complaints').insert(row).select().single();
      if (error) throw error;
      return data;
    }
    const full = { id: crypto.randomUUID(), ...row };
    memory.push(full);
    return full;
  },
  async update(id, patch) {
    const next = { ...patch, updated_at: new Date().toISOString() };
    if (usingSupabase) {
      const { data, error } = await supabase.from('complaints').update(next).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const idx = memory.findIndex((r) => r.id === id);
    memory[idx] = { ...memory[idx], ...next };
    return memory[idx];
  },
  async reset() {
    const seed = buildSeed();
    if (usingSupabase) {
      const del = await supabase.from('complaints').delete().not('id', 'is', null);
      if (del.error) throw del.error;
      const ins = await supabase.from('complaints').insert(seed);
      if (ins.error) throw ins.error;
      return;
    }
    memory = seed.map((r) => ({ id: crypto.randomUUID(), ...r }));
  },
};

/* ───────────────────────── Express app ───────────────────────── */
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'admin123';
const sessions = new Set();
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();
const isAdmin = (req) => sessions.has(req.get('x-admin-token'));
const requireAdmin = (req, res, next) =>
  isAdmin(req) ? next() : res.status(401).json({ error: 'Admin login required. Please log in again.', code: 'admin' });

// Citizen OTP login (sessions + OTPs live in memory; a server restart logs everyone out)
const otps = new Map();
const otpHourly = new Map(); // email -> timestamps (limits code requests)
const citizenSessions = new Map();
const citizenEmail = (req) => {
  const token = req.get('x-citizen-token');
  const s = citizenSessions.get(token);
  if (!s) return null;
  if (s.exp < Date.now()) { citizenSessions.delete(token); return null; }
  return s.email;
};
const requireCitizen = (req, res, next) => {
  const m = citizenEmail(req);
  if (!m) return res.status(401).json({ error: 'Please log in with your email first.', code: 'citizen' });
  req.citizen = m;
  next();
};

const maskMobile = (m = '') => `${m.slice(0, 2)}XXXXXX${m.slice(-2)}`;
const maskEmail = (e = '') => {
  const [u = '', d = ''] = String(e).split('@');
  return d ? `${u.slice(0, 2)}***@${d}` : maskMobile(e);
};
const maskName = (n = '') => {
  const p = n.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '';
};

// What each caller may see. Admins and the filing citizen see everything of theirs; everyone else gets masked contact details.
function view(row, req) {
  const { upvoters = [], ...rest } = row;
  const cm = citizenEmail(req);
  const extra = { supported_by_me: !!cm && upvoters.includes(cm), is_mine: !!cm && row.email === cm };
  if (isAdmin(req) || extra.is_mine) return { ...rest, ...extra };
  return {
    ...rest,
    ...extra,
    mobile: row.mobile ? maskMobile(row.mobile) : null,
    email: row.email ? maskEmail(row.email) : null,
    citizen_name: maskName(row.citizen_name),
    sms_log: (row.sms_log || []).map((x) => ({ ...x, to: maskEmail(x.to || '') })),
  };
}

function distanceM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '6mb' }));

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: usingSupabase ? 'supabase' : 'memory',
    ai: ai ? 'gemini' : 'keyword',
    sms: process.env.FAST2SMS_API_KEY ? 'fast2sms' : 'simulated',
    otp: emailOn() ? 'email' : 'demo',
  });
});

// Live preview while typing: keyword classifier only (instant, no API quota used)
app.post('/api/classify', (req, res) => {
  const { title = '', description = '' } = req.body || {};
  const r = keywordClassify(String(title), String(description));
  const { department, sla_hours } = CATEGORY_MAP[r.category];
  res.json({ ...r, department, sla_hours });
});

app.post('/api/admin/login', (req, res) => {
  if (!checkCaptcha(req.body?.captcha_id, req.body?.captcha)) return res.status(400).json({ error: 'Captcha is wrong or expired. Please try again.' });
  const ok = crypto.timingSafeEqual(sha(req.body?.passcode ?? ''), sha(ADMIN_PASSCODE));
  if (!ok) return res.status(401).json({ error: 'Wrong passcode.' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  res.json({ token });
});

app.post('/api/admin/logout', (req, res) => {
  sessions.delete(req.get('x-admin-token'));
  res.json({ ok: true });
});

app.get('/api/complaints', wrap(async (req, res) => res.json((await store.list()).map((r) => view(r, req)))));

app.get('/api/complaints/:ticketCode', wrap(async (req, res) => {
  const row = await store.find(req.params.ticketCode);
  if (!row) return bad(res, `No complaint found for ${req.params.ticketCode.toUpperCase()}. Check the ID and try again.`, 404);
  res.json(view(row, req));
}));

app.post('/api/complaints', wrap(async (req, res) => {
  const b = req.body || {};
  const name = String(b.citizen_name || '').trim();
  const mobile = String(b.mobile || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const title = String(b.title || '').trim();
  const description = String(b.description || '').trim();
  if (name.length < 2) return bad(res, 'Enter the citizen full name.');
  if (!EMAIL_RE.test(email)) return bad(res, 'Enter a valid email address.');
  if (mobile && !/^\d{10}$/.test(mobile)) return bad(res, 'Mobile number must be 10 digits.');
  if (!WARDS[b.ward]) return bad(res, 'Select a valid Belagavi ward.');
  if (title.length < 5) return bad(res, 'Issue title must be at least 5 characters.');
  if (description.length < 15) return bad(res, 'Describe the issue in at least 15 characters.');
  const photo = b.before_photo_url ? String(b.before_photo_url) : null;
  if (photo && photo.length > 4_000_000) return bad(res, 'Photo is too large. Use a smaller image.', 413);

  const [wLat, wLng] = WARDS[b.ward];
  const latitude = Number.isFinite(Number(b.latitude)) ? Number(b.latitude) : wLat;
  const longitude = Number.isFinite(Number(b.longitude)) ? Number(b.longitude) : wLng;

  const c = await classifyComplaint(title, description);
  const sla_deadline = iso(Date.now() + c.sla_hours * HOUR);

  for (let attempt = 0; attempt < 3; attempt++) {
    const ticket_code = await store.nextTicketCode();
    const sms = await notify(
      { email, mobile },
      `Complaint ${ticket_code} registered`,
      `Belagavi Seva: Complaint ${ticket_code} registered and assigned to ${c.department}. Expected resolution by ${fmtDate(sla_deadline)}. Track it with this ticket ID.`
    );
    try {
      const row = await store.insert({
        ticket_code,
        citizen_name: name,
        mobile: mobile || null,
        email,
        ward: b.ward,
        address: String(b.address || '').trim() || `${b.ward}, Belagavi`,
        title,
        description,
        category: c.category,
        department: c.department,
        priority: c.priority,
        status: 'Classified',
        latitude,
        longitude,
        before_photo_url: photo,
        after_photo_url: null,
        officer_remarks: null,
        sla_hours: c.sla_hours,
        sla_deadline,
        resolved_at: null,
        sms_log: sms,
        upvotes: 0,
        upvoters: [],
        feedback_rating: null,
        feedback_comment: null,
        feedback_at: null,
        reopened_count: 0,
        reopen_reason: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      const { upvoters: _hidden, ...own } = row;
      return res.status(201).json({ complaint: own, classification: c });
    } catch (err) {
      if (err.code === '23505' && attempt < 2) continue; // ticket code collision, retry
      throw err;
    }
  }
}));

app.patch('/api/complaints/:id', requireAdmin, wrap(async (req, res) => {
  const current = await store.find(req.params.id);
  if (!current) return bad(res, 'Complaint not found.', 404);
  const { status, after_photo_url, officer_remarks, notify_citizen = true } = req.body || {};
  if (status !== undefined && !STATUSES.includes(status)) return bad(res, `Status must be one of: ${STATUSES.join(', ')}.`);
  if (after_photo_url && String(after_photo_url).length > 4_000_000) return bad(res, 'Proof photo is too large.', 413);

  const nextStatus = status ?? current.status;
  const nextAfter = after_photo_url !== undefined ? (after_photo_url || null) : current.after_photo_url;
  if (nextStatus === 'Resolved' && !nextAfter) return bad(res, 'Attach an after-resolution proof photo before marking this ticket Resolved.');

  const patch = {};
  if (status !== undefined) patch.status = status;
  if (after_photo_url !== undefined) patch.after_photo_url = nextAfter;
  if (officer_remarks !== undefined) patch.officer_remarks = String(officer_remarks).trim() || null;
  if (nextStatus === 'Resolved' && current.status !== 'Resolved') patch.resolved_at = new Date().toISOString();
  if (nextStatus !== 'Resolved' && current.resolved_at) patch.resolved_at = null;

  const statusChanged = nextStatus !== current.status;
  if (notify_citizen && (statusChanged || patch.officer_remarks)) {
    const code = current.ticket_code;
    const text = {
      Classified: `Complaint ${code} is classified and assigned to ${current.department}.`,
      'In Progress': `Work has started on complaint ${code} (${current.department}).`,
      Resolved: `Complaint ${code} has been resolved. Thank you for helping Belagavi.`,
    }[nextStatus];
    const remark = patch.officer_remarks ? ` Officer note: ${patch.officer_remarks.slice(0, 80)}` : '';
    const entries = await notify(current, `Update on ${code}`, `Belagavi Seva: ${text}${remark}`);
    patch.sms_log = [...(current.sms_log || []), ...entries];
  }

  res.json(view(await store.update(current.id, patch), req));
}));

// ---------- Citizen OTP login ----------
app.get('/api/captcha', (_req, res) => {
  const { text: _secret, ...pub } = makeCaptcha();
  res.set('Cache-Control', 'no-store').json(pub);
});

app.post('/api/auth/request-otp', wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return bad(res, 'Enter a valid email address.');
  if (!checkCaptcha(req.body?.captcha_id, req.body?.captcha)) return bad(res, 'Captcha is wrong or expired. Please try again.');
  const prev = otps.get(email);
  if (prev && Date.now() - prev.sentAt < 30_000) return bad(res, 'Please wait 30 seconds before requesting another code.', 429);
  const recent = (otpHourly.get(email) || []).filter((ts) => Date.now() - ts < 3600_000);
  if (recent.length >= 5) return bad(res, 'Too many code requests for this email. Try again in an hour.', 429);
  recent.push(Date.now());
  otpHourly.set(email, recent);

  const otp = String(crypto.randomInt(100000, 1000000));
  otps.set(email, { hash: sha(otp).toString('hex'), expires: Date.now() + 10 * 60_000, attempts: 0, sentAt: Date.now() });
  const mail = await sendEmail(email, 'Your Belagavi Seva login code', `Your Belagavi Seva login code is ${otp}. It is valid for 10 minutes. If you did not request it, you can ignore this email.`);
  if (!mail.ok) {
    otps.delete(email); // never reveal the code when real email is configured but delivery failed
    return bad(res, `Could not send the email (${mail.error}). Please try again.`, 502);
  }
  const demo = mail.mode === 'simulated'; // no SMTP configured: show the code on screen so the demo works
  res.json({ ok: true, sent: true, demo, ...(demo ? { demo_otp: otp } : {}) });
}));

app.post('/api/auth/verify-otp', wrap(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const otp = String(req.body?.otp || '').trim();
  const rec = otps.get(email);
  if (!rec || rec.expires < Date.now()) return bad(res, 'Code expired. Request a new one.');
  if (rec.attempts >= 5) { otps.delete(email); return bad(res, 'Too many wrong attempts. Request a new code.', 429); }
  rec.attempts += 1;
  if (!crypto.timingSafeEqual(sha(otp), Buffer.from(rec.hash, 'hex'))) return bad(res, 'Wrong code. Try again.');
  otps.delete(email);
  const token = crypto.randomBytes(24).toString('hex');
  citizenSessions.set(token, { email, exp: Date.now() + 7 * 24 * HOUR });
  res.json({ token, email });
}));

app.post('/api/auth/logout', (req, res) => {
  citizenSessions.delete(req.get('x-citizen-token'));
  res.json({ ok: true });
});

app.get('/api/me/complaints', requireCitizen, wrap(async (req, res) => {
  const all = await store.list();
  res.json(all.filter((r) => r.email === req.citizen).map((r) => view(r, req)));
}));

// ---------- Duplicate check, support ("Me too"), feedback ----------
app.post('/api/duplicates', wrap(async (req, res) => {
  const { title = '', description = '', latitude, longitude } = req.body || {};
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.json([]);
  const guess = keywordClassify(String(title), String(description));
  if (!guess.matched) return res.json([]);
  const all = await store.list();
  const hits = all
    .filter((r) => r.status !== 'Resolved' && r.category === guess.category)
    .map((r) => ({ r, d: distanceM(lat, lng, r.latitude, r.longitude) }))
    .filter((x) => x.d <= 300)
    .sort((a, b) => a.d - b.d)
    .slice(0, 3);
  res.json(hits.map(({ r, d }) => ({ ...view(r, req), distance_m: Math.round(d) })));
}));

app.post('/api/complaints/:id/support', requireCitizen, wrap(async (req, res) => {
  const t = await store.find(req.params.id);
  if (!t) return bad(res, 'Complaint not found.', 404);
  if (t.status === 'Resolved') return bad(res, 'This complaint is already resolved.');
  if (t.email === req.citizen) return bad(res, 'You filed this complaint, so you already support it.');
  const ups = t.upvoters || [];
  if (ups.includes(req.citizen)) return bad(res, 'You already support this complaint.', 409);
  const upvotes = (t.upvotes || 0) + 1;
  const patch = { upvotes, upvoters: [...ups, req.citizen] };
  // Data-driven priority: 10+ affected citizens means at least High
  if (upvotes >= 10 && PRIORITIES.indexOf(t.priority) < PRIORITIES.indexOf('High')) patch.priority = 'High';
  res.json(view(await store.update(t.id, patch), req));
}));

app.post('/api/complaints/:id/feedback', requireCitizen, wrap(async (req, res) => {
  const t = await store.find(req.params.id);
  if (!t) return bad(res, 'Complaint not found.', 404);
  if (t.email !== req.citizen) return bad(res, 'Only the citizen who filed this complaint can rate or reopen it.', 403);
  if (t.status !== 'Resolved') return bad(res, 'Feedback opens once the complaint is resolved.');
  const { rating, comment = '', reopen = false } = req.body || {};
  const text = String(comment).trim().slice(0, 500);
  let updated;
  if (reopen) {
    if (text.length < 5) return bad(res, 'Tell us briefly what is still not fixed (at least 5 characters).');
    const sms = await notify(t, `Complaint ${t.ticket_code} reopened`, `Belagavi Seva: Complaint ${t.ticket_code} has been reopened and is back with ${t.department}.`);
    updated = await store.update(t.id, {
      status: 'Classified',
      resolved_at: null,
      after_photo_url: null,
      priority: PRIORITIES.indexOf(t.priority) < PRIORITIES.indexOf('High') ? 'High' : t.priority,
      reopened_count: (t.reopened_count || 0) + 1,
      reopen_reason: text,
      feedback_rating: null,
      feedback_comment: null,
      feedback_at: null,
      sla_deadline: iso(Date.now() + t.sla_hours * HOUR),
      sms_log: [...(t.sms_log || []), ...sms],
    });
  } else {
    const r = Number(rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) return bad(res, 'Choose a rating from 1 to 5.');
    if (t.feedback_rating) return bad(res, 'You have already rated this complaint.', 409);
    updated = await store.update(t.id, { feedback_rating: r, feedback_comment: text || null, feedback_at: new Date().toISOString() });
  }
  res.json(view(updated, req));
}));

app.post('/api/reset', requireAdmin, wrap(async (_req, res) => {
  await store.reset();
  res.json({ ok: true });
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

await initStore();
app.listen(PORT, () => {
  if (!process.env.ADMIN_PASSCODE) console.warn('[ADMIN] ADMIN_PASSCODE not set - using the default "admin123". Set your own in server/.env.');
  console.log(`Belagavi Seva API running on http://localhost:${PORT}`);
  console.log(`AI: ${ai ? 'Gemini (keyword fallback on error)' : 'keyword classifier'} | Email: ${emailOn() ? 'SMTP' : 'demo (logged only)'} | SMS: ${process.env.FAST2SMS_API_KEY ? 'Fast2SMS' : 'simulated'}`);
});
