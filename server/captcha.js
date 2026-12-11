import crypto from 'node:crypto';

// Server-side image captcha (SVG). One-time use, expires in 5 minutes.
const captchas = new Map();
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (0/O, 1/l/I)
const COLORS = ['#0F2942', '#1B4472', '#143556', '#334155'];
const rnd = (a, b) => crypto.randomInt(a, b + 1);

export function makeCaptcha() {
  const now = Date.now();
  for (const [k, v] of captchas) if (v.exp < now) captchas.delete(k);
  if (captchas.size > 2000) captchas.delete(captchas.keys().next().value);

  let text = '';
  for (let i = 0; i < 5; i += 1) text += CHARS[crypto.randomInt(CHARS.length)];

  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="170" height="48" viewBox="0 0 170 48"><rect width="170" height="48" fill="#F1F5F9"/>';
  for (let i = 0; i < 5; i += 1) svg += `<line x1="${rnd(0, 170)}" y1="${rnd(0, 48)}" x2="${rnd(0, 170)}" y2="${rnd(0, 48)}" stroke="#94A3B8" stroke-width="1.2"/>`;
  [...text].forEach((ch, i) => {
    const x = 16 + i * 29;
    const y = rnd(31, 37);
    svg += `<text x="${x}" y="${y}" font-size="${rnd(24, 30)}" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill="${COLORS[rnd(0, 3)]}" transform="rotate(${rnd(-18, 18)} ${x} ${y})">${ch}</text>`;
  });
  for (let i = 0; i < 25; i += 1) svg += `<circle cx="${rnd(0, 170)}" cy="${rnd(0, 48)}" r="1" fill="#64748B"/>`;
  svg += '</svg>';

  const id = crypto.randomBytes(12).toString('hex');
  captchas.set(id, { text, exp: now + 5 * 60_000 });
  return { id, svg, text };
}

export function checkCaptcha(id, answer) {
  const key = String(id || '');
  const c = captchas.get(key);
  captchas.delete(key); // one-time use, even when wrong
  return !!c && c.exp > Date.now() && String(answer || '').trim().toLowerCase() === c.text.toLowerCase();
}
