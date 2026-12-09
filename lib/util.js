// Core helpers shared by every Function: crypto, tokens, mail, validation.
const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(msg));
}
export const hmacHex = async (k, m) => hex(await hmac(k, m));
export const safeEq = (a, b) => {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export const J = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');

export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '')) && String(e).length <= 120;
export const cleanPhone = p => String(p || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
export const phoneOk = p => /^[6-9]\d{9}$/.test(cleanPhone(p));
export const strongPw = p => typeof p === 'string' && p.length >= 8 && p.length <= 100 && /[A-Za-z]/.test(p) && /\d/.test(p);

// ---------- passwords (PBKDF2, 100k is the Workers maximum) ----------
export async function hashPw(p, salt = crypto.randomUUID()) {
  const k = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, k, 256);
  return salt + '$' + hex(bits);
}
export const checkPw = async (p, h) => safeEq(await hashPw(p, String(h || '').split('$')[0]), h || '');

// ---------- session tokens (HMAC signed, 7 days) ----------
export async function sign(data, secret) {
  const p = b64u(enc.encode(JSON.stringify({ ...data, iat: Date.now(), exp: Date.now() + 6048e5 })));
  return p + '.' + b64u(await hmac(secret, p));
}
export async function verify(token, secret) {
  try {
    const [p, g] = String(token).split('.');
    if (!safeEq(b64u(await hmac(secret, p)), g || '')) return;
    const d = JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')));
    if (d.exp > Date.now()) return d;
  } catch { /* invalid token */ }
}

// ---------- email via Resend ----------
const toText = h => String(h).replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|tr|div|h\d)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
export const mailOn = env => !!(env.RESEND_KEY && env.MAIL_FROM);
export async function mail(env, { to, subject, html, replyTo, attachments }) {
  if (!mailOn(env) || !to) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.RESEND_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html, text: toText(html), reply_to: replyTo || env.SUPPORT_EMAIL || undefined, ...(attachments && attachments.length && { attachments }) })
    });
    if (!r.ok) console.log('mail failed', r.status, await r.text());
    return r.ok;
  } catch (e) { console.log('mail error', String(e)); return false; }
}

export const rand6 = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');

// Strip control characters, trim and cut to n characters (used for every free-text field).
export const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
// "YYYY-MM-DD HH:MM:SS" in UTC, the same shape SQLite's datetime('now') gives, so dates compare as text.
export const sqlNow = (d = new Date()) => d.toISOString().slice(0, 19).replace('T', ' ');

// Product photos live in /products/ as WebP in three sizes: NAME.webp (1200 px), NAME-sm.webp (560 px, cards) and NAME-th.webp (160 px, thumbnails).
// The version in the URL lets the files be cached for a year; bump ASSET_V when a photo is replaced under the same name.
export const ASSET_V = '33';
export const pimg = (u, k = '') => {
  u = String(u || '');
  const m = /^\/products\/([\w.-]+?)(?:-(?:sm|th))?\.(?:webp|jpg)$/.exec(u);
  if (m) return `/products/${m[1]}${k ? '-' + k : ''}.webp?v=${ASSET_V}`;
  // Photos uploaded in Admin (p-<id>.webp) also have -sm and -th copies, made in the browser at upload time.
  const n = /^\/img\/(p-[a-f0-9-]{36})(?:-(?:sm|th))?\.(webp|jpg)$/.exec(u);
  return n ? `/img/${n[1]}${k ? '-' + k : ''}.${n[2]}` : u;
};

// Per-product accent colour (Admin -> product -> Look). Only #rrggbb is ever accepted or printed into a page.
export const colorOk = c => /^#[0-9a-fA-F]{6}$/.test(String(c || ''));
// CSS variables for one colour: --pc accent, --pd a darkened copy (always dark enough for white text), --pt a faint tint for the paper behind the bottle.
export const lookVars = c => {
  if (!colorOk(c)) return '';
  const h = c.slice(1).toLowerCase(), d = [0, 2, 4].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .45).toString(16).padStart(2, '0')).join('');
  return `--pc:#${h};--pd:#${d};--pt:#${h}26`;
};

// Home hero arc (v35): angle in degrees -> position of one product on the arc. x and y are % of the product's own width.
// The same maths is in src/app.js, which moves the products when the page is scrolled.
export const ARC_ANGLES = [0, 15, -15, 30, -30]; // first hero in the centre, the next on the right, then left ...
export const arcPos = a => { const t = a * Math.PI / 180; return { x: +(Math.sin(t) * 140).toFixed(1), y: +((1 - Math.cos(t)) * 140).toFixed(1), r: a, s: +(1 - Math.abs(a) / 110).toFixed(3), z: Math.round(Math.cos(t) * 100) }; };
