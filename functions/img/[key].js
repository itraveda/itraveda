// Serves photos uploaded in Admin: from R2 when it is connected, otherwise from the database (table img_store).
// Keys: <uuid>.<ext> (old uploads) and p-<uuid>[-sm|-th].<ext> (new uploads, 3 sizes). If a small copy is missing,
// the full photo is served instead, so a card never shows a broken picture.
const KEY = /^((?:p-)?[a-f0-9-]{36})(-(?:sm|th))?\.(jpg|png|webp|gif)$/;
const HEAD = (type, fallback) => ({ 'content-type': type || 'image/jpeg', 'cache-control': fallback ? 'public,max-age=300' : 'public,max-age=31536000,immutable', 'x-content-type-options': 'nosniff' });
export async function onRequest({ env, params }) {
  const m = KEY.exec(params.key);
  if (!m) return new Response('Not found', { status: 404 });
  if (env.R2) {
    let o = await env.R2.get(params.key), fallback = false;
    if (!o && m[2]) { o = await env.R2.get(m[1] + '.' + m[3]); fallback = true; }
    if (o) return new Response(o.body, { headers: HEAD(o.httpMetadata?.contentType, fallback) });
  }
  // photos kept in the database (used when R2 is not connected, and for photos saved before R2 was connected)
  try {
    let r = await env.DB.prepare('select type,data from img_store where k=?').bind(params.key).first(), fallback = false;
    if (!r && m[2]) { r = await env.DB.prepare('select type,data from img_store where k=?').bind(m[1] + '.' + m[3]).first(); fallback = true; }
    if (r) { const bin = atob(r.data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Response(u8, { headers: HEAD(r.type, fallback) }); }
  } catch { /* table not created yet: no photos saved there */ }
  return new Response('Not found', { status: 404 });
}
