import { esc, inr } from '../../lib/util.js';
import { orderNo } from '../../lib/site.js';

export async function onRequest({ env, params }) {
  const o = await env.DB.prepare('select * from orders where ref=?').bind(params.ref).first();
  if (!o) return new Response('Invoice not found', { status: 404 });
  const items = JSON.parse(o.items), d = new Date(o.created.replace(' ', 'T') + 'Z');
  const y = d.getUTCFullYear(), after = d.getUTCMonth() > 2, fy = `${after ? y : y - 1}-${String((after ? y + 1 : y) % 100).padStart(2, '0')}`;
  const no = `INV/${fy}/${String(o.id).padStart(5, '0')}`;
  const rate = +(env.GST_RATE || 18), base = Math.round(o.total / (1 + rate / 100)), tax = o.total - base;
  const same = !!env.SELLER_STATE && env.SELLER_STATE.trim().toLowerCase() === String(o.state || '').trim().toLowerCase();
  const split = same ? `CGST (${rate / 2}%): ${inr(tax - Math.floor(tax / 2))} · SGST (${rate / 2}%): ${inr(Math.floor(tax / 2))}` : `IGST (${rate}%): ${inr(tax)}`;
  const html = `<!doctype html><html lang="en-IN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${no}</title><link rel="stylesheet" href="/style.css"><body class="inv-page"><div class="inv">
<h1>${esc(env.BIZ_NAME || 'Itraveda')}</h1><p>${esc(env.BIZ_ADDR || 'Lucknow, Uttar Pradesh, India')}<br>GSTIN: ${esc(env.GSTIN || '-')}</p>
<h2>Tax Invoice ${no}</h2><p>Order ${orderNo(o.id)} · Date: ${esc(o.created)} (UTC) · Payment: ${esc(o.method.toUpperCase())} (${esc(o.status)})${env.HSN ? `<br>HSN: ${esc(env.HSN)}` : ''}</p>
<p><b>Bill / ship to</b><br>${esc(o.name)}<br>${esc(o.addr)}${o.state ? '<br>' + esc(o.state) : ''}<br>${esc(o.phone)}</p>
<table class="tbl"><tr><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr>${items.map(i => `<tr><td>${esc(i.n)}</td><td class="r">${i.q}</td><td class="r">${inr(i.p)}</td><td class="r">${inr(i.p * i.q)}</td></tr>`).join('')}
${o.discount ? `<tr><td colspan="3">Coupon ${esc(o.coupon)}</td><td class="r">−${inr(o.discount)}</td></tr>` : ''}${o.prepaid_off ? `<tr><td colspan="3">Online payment discount</td><td class="r">−${inr(o.prepaid_off)}</td></tr>` : ''}<tr><td colspan="3">Shipping</td><td class="r">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr class="tot"><td colspan="3">Total (inclusive of all taxes)</td><td class="r">${inr(o.total)}</td></tr></table>
<p>Amount before tax: ${inr(base)} · ${split}</p><p class="muted"><small>Prices include GST. Confirm the GST rate (GST_RATE) and HSN with your CA.</small></p>
<button class="btn" onclick="print()">Print / save as PDF</button></div></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}
