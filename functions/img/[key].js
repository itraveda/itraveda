// Serves photos uploaded in Admin from R2.
// Keys: <uuid>.<ext> (old uploads) and p-<uuid>[-sm|-th].<ext> (new uploads, 3 sizes). If a small copy is missing,
// the full photo is served instead, so a card never shows a broken picture.
const KEY = /^((?:p-)?[a-f0-9-]{36})(-(?:sm|th))?\.(jpg|png|webp|gif)$/;
export async function onRequest({ env, params }) {
  const m = KEY.exec(params.key);
  if (!env.R2 || !m) return new Response('Not found', { status: 404 });
  let o = await env.R2.get(params.key), fallback = false;
  if (!o && m[2]) { o = await env.R2.get(m[1] + '.' + m[3]); fallback = true; }
  if (!o) return new Response('Not found', { status: 404 });
  return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': fallback ? 'public,max-age=300' : 'public,max-age=31536000,immutable', 'x-content-type-options': 'nosniff' } });
}
