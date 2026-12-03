export async function onRequest({ env, params }) {
  if (!env.R2 || !/^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/.test(params.key)) return new Response('Not found', { status: 404 });
  const o = await env.R2.get(params.key);
  if (!o) return new Response('Not found', { status: 404 });
  return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'public,max-age=31536000,immutable', 'x-content-type-options': 'nosniff' } });
}
