// Runs before every Function. Two jobs:
// 1. Security headers on EVERY response. (The public/_headers file only covers static files, not pages and API answers made by Functions.)
// 2. A short edge cache for public GET responses (pages, product list, photos) so most visits never touch the database or R2.
//    Only responses that say "public" in their own cache-control are stored, never one with an Authorization header, and never an error.
const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=31536000',
  // No plugins, no <base> tricks, nobody can frame the site, forms only post back to this site.
  'content-security-policy': "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
};
const secure = res => {
  const h = new Headers(res.headers);
  for (const k in SECURITY) if (!h.has(k)) h.set(k, SECURITY[k]);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

export async function onRequest(ctx) {
  const { request } = ctx;
  let cache = null;
  try { if (request.method === 'GET' && !request.headers.has('authorization') && typeof caches !== 'undefined') cache = caches.default; } catch { cache = null; }
  if (cache) { try { const hit = await cache.match(request); if (hit) return secure(hit); } catch { /* fall through to a normal response */ } }
  const res = await ctx.next();
  if (cache && res.status === 200 && /(^|[\s,])public/i.test(res.headers.get('cache-control') || '') && !res.headers.has('set-cookie')) {
    try { ctx.waitUntil(cache.put(request, res.clone())); } catch { /* caching is best effort */ }
  }
  return secure(res);
}
