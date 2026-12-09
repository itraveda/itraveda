// Printable tax invoice for one order. The order ref is an unguessable UUID, so only the customer (and you) can open it.
import { siteOrigin } from '../../lib/site.js';
import { renderInvoice } from '../../lib/invoice.js';

export async function onRequest({ env, params, request }) {
  const o = await env.DB.prepare('select * from orders where ref=?').bind(params.ref).first();
  if (!o) return new Response('Invoice not found', { status: 404 });
  const r = await renderInvoice(env, o, { origin: siteOrigin(env, request) });
  return new Response(r.html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } });
}
