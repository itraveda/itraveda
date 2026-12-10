// Runs before every Function. Two jobs:
// 1. Security headers on EVERY response. (The public/_headers file only covers static files, not pages and API answers made by Functions.)
// 2. A short edge cache for public GET responses (pages, product list, photos) so most visits never touch the database or R2.
//    Only responses that say "public" in their own cache-control are stored, never one with an Authorization header, and never an error.
import { getSettings } from '../lib/settings.js';
const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
  // No plugins, no <base> tricks, nobody can frame the site, forms only post back to this site.
  'content-security-policy': "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
};
// Ad links carry a different tracking tag on every click (?fbclid=..., ?utm_...). The page is the same, so the cache ignores those tags
// (the visitor's own address bar and the browser script still see them).
const TRACK = /^(utm_|fbclid$|gclid$|gbraid$|wbraid$|msclkid$|igshid$|campaign_id$|ad_id$|adset_id$|mc_)/i;
const cacheKey = request => {
  const u = new URL(request.url); let hit = false;
  for (const k of [...u.searchParams.keys()]) if (TRACK.test(k)) { u.searchParams.delete(k); hit = true; }
  return hit ? new Request(u.toString(), { method: 'GET' }) : request;
};
const secure = res => {
  const h = new Headers(res.headers);
  for (const k in SECURITY) if (!h.has(k)) h.set(k, SECURITY[k]);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

export async function onRequest(ctx) {
  const { request } = ctx;
  let cache = null, key = request;
  try { if (request.method === 'GET' && !request.headers.has('authorization') && typeof caches !== 'undefined') cache = caches.default; key = cacheKey(request); } catch { cache = null; }
  if (cache) { try { const hit = await cache.match(key); if (hit) return secure(hit); } catch { /* fall through to a normal response */ } }
  try { await getSettings(ctx.env); } catch { /* defaults */ } // loads the delivery / online-payment numbers saved in Admin
  const res = await ctx.next();
  if (cache && res.status === 200 && /(^|[\s,])public/i.test(res.headers.get('cache-control') || '') && !res.headers.has('set-cookie')) {
    try { ctx.waitUntil(cache.put(key, res.clone())); } catch { /* caching is best effort */ }
  }
  return secure(res);
}
