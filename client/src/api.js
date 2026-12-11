import axios from 'axios';

const rawUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const configuredUrl = rawUrl && !rawUrl.endsWith('/api') ? `${rawUrl}/api` : rawUrl;
const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(configuredUrl);
const baseURL = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && isLocalhostUrl
  ? '/api'
  : (configuredUrl || '/api');

const http = axios.create({ baseURL, timeout: 45000 });

export const citizenAuth = {
  get: () => { try { const v = JSON.parse(localStorage.getItem('bsCitizen')); return v?.mobile ? v : null; } catch { return null; } },
  set: (v) => { try { localStorage.setItem('bsCitizen', JSON.stringify(v)); } catch { /* blocked */ } window.dispatchEvent(new Event('citizen-auth')); },
  clear: () => { try { localStorage.removeItem('bsCitizen'); } catch { /* blocked */ } window.dispatchEvent(new Event('citizen-auth')); },
};

export const auth = {
  get: () => sessionStorage.getItem('adminToken'),
  set: (t) => { sessionStorage.setItem('adminToken', t); window.dispatchEvent(new Event('admin-auth')); },
  clear: () => { sessionStorage.removeItem('adminToken'); window.dispatchEvent(new Event('admin-auth')); },
};

http.interceptors.request.use((cfg) => {
  const t = auth.get();
  if (t) cfg.headers['x-admin-token'] = t;
  const c = citizenAuth.get();
  if (c?.token) cfg.headers['x-citizen-token'] = c.token;
  return cfg;
});

http.interceptors.response.use((r) => r, (e) => {
  const code = e.response?.data?.code;
  if (e.response?.status === 401 && code === 'admin') auth.clear();
  if (e.response?.status === 401 && code === 'citizen') citizenAuth.clear();
  return Promise.reject(e);
});

export const api = {
  requestOtp: (payload) => http.post('/auth/request-otp', payload).then((r) => r.data),
  verifyOtp: (mobile, otp, otpToken) => http.post('/auth/verify-otp', { mobile, otp, otpToken }).then((r) => { citizenAuth.set(r.data); return r.data; }),
  citizenLogout: () => http.post('/auth/logout').catch(() => {}).finally(() => citizenAuth.clear()),
  mine: () => http.get('/me/complaints').then((r) => r.data),
  duplicates: (payload) => http.post('/duplicates', payload).then((r) => r.data),
  support: (id) => http.post(`/complaints/${id}/support`).then((r) => r.data),
  feedback: (id, payload) => http.post(`/complaints/${id}/feedback`, payload).then((r) => r.data),
  login: (payload) => http.post('/admin/login', payload).then((r) => { auth.set(r.data.token); return r.data; }),
  logout: () => http.post('/admin/logout').catch(() => {}).finally(() => auth.clear()),
  health: () => http.get('/health').then((r) => r.data),
  list: () => http.get('/complaints').then((r) => r.data),
  get: (code) => http.get(`/complaints/${encodeURIComponent(code)}`).then((r) => r.data),
  create: (payload) => http.post('/complaints', payload).then((r) => r.data),
  update: (id, payload) => http.patch(`/complaints/${id}`, payload).then((r) => r.data),
  remove: (id) => http.delete(`/complaints/${id}`).then((r) => r.data),
  classify: (payload) => http.post('/classify', payload).then((r) => r.data),
  chat: (payload) => http.post('/chat', payload).then((r) => r.data),
  reset: () => http.post('/reset').then((r) => r.data),
};

export const errMsg = (e) =>
  e?.response?.data?.error || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check your Render/Vercel API deployment.' : e?.message) || 'Something went wrong.';
