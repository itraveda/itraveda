// Printable tax invoice for one order. The order ref is an unguessable UUID, so only the customer (and you) can open it.
import { esc, inr } from '../../lib/util.js';
import { orderNo, biz } from '../../lib/site.js';

const A = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const B = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = n => n < 20 ? A[n] : B[Math.floor(n / 10)] + (n % 10 ? ' ' + A[n % 10] : '');
const three = n => (n >= 100 ? A[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + two(n % 100);
// Amount in words, Indian system (lakh / crore).
function words(n) {
  n = Math.round(n); if (!n) return 'Zero Rupees Only';
  const p = [], cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, rest = n % 1000;
  if (cr) p.push(three(cr) + ' Crore'); if (lk) p.push(two(lk) + ' Lakh'); if (th) p.push(two(th) + ' Thousand'); if (rest) p.push(three(rest));
  return 'Rupees ' + p.join(' ') + ' Only';
}

const METHOD = { cod: 'Cash on Delivery', razorpay: 'Online (Razorpay)', cashfree: 'Online (Cashfree)' };
function payState(o) {
  if (['cancelled', 'expired'].includes(o.status)) return ['Cancelled', 'bad'];
  if (o.method === 'cod') return o.status === 'delivered' ? ['Paid · Cash on Delivery', 'ok'] : ['Payable on delivery', 'warn'];
  return o.status === 'pending' ? ['Payment pending', 'warn'] : ['Paid online', 'ok'];
}

const CSS = `
:root{--m:#6b1f2a;--md:#4a1219;--g:#b8893b;--ink:#2b2118;--mute:#7a6c5d;--line:#e6dac5;--ok:#2f6b3f;--okbg:#e6f2e9;--warn:#9a6a10;--warnbg:#fbf0d6;--err:#a3262f;--errbg:#fbe7e8}
*{box-sizing:border-box}
body{margin:0;background:#efe9dc;color:var(--ink);font:13.5px/1.55 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{max-width:820px;margin:26px auto;background:#fff;border-radius:6px;box-shadow:0 10px 40px #4a121926;overflow:hidden}
.head{background:var(--md);color:#fff;padding:30px 36px;display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;border-bottom:4px solid var(--g)}
.brand>b{display:block;font:700 30px 'Cormorant Garamond',Georgia,serif;letter-spacing:.22em}
.brand span{display:block;color:#e9d3a0;font-size:12px;letter-spacing:.08em;margin-bottom:10px}
.brand p{margin:0;color:#e9d9d9;font-size:12.5px;max-width:300px}
.doc{text-align:right}
.doc h1{margin:0;font:600 13px Inter,sans-serif;letter-spacing:.3em;color:#e9d3a0}
.doc strong{display:block;font:700 26px 'Cormorant Garamond',Georgia,serif;margin:4px 0 8px}
.doc p{margin:0;font-size:12.5px;color:#e9d9d9}
.body{padding:28px 36px 30px}
.meta{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:22px;margin-bottom:26px}
.meta h3{margin:0 0 6px;font:600 10.5px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
.meta p{margin:0 0 2px}
.meta b{font-weight:600}
.badge{display:inline-block;border-radius:999px;padding:3px 12px;font-weight:600;font-size:12px;margin-top:4px}
.badge.ok{background:var(--okbg);color:var(--ok)}.badge.warn{background:var(--warnbg);color:var(--warn)}.badge.bad{background:var(--errbg);color:var(--err)}
table{width:100%;border-collapse:collapse}
.items th{background:#faf5ea;text-align:left;font:600 10.5px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);padding:10px 12px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.items td{padding:12px;border-bottom:1px solid #f0e8d6;vertical-align:top}
.items .r,.tax .r,.sum .r{text-align:right}.items .c{text-align:center}
.nowrap{white-space:nowrap}
.under{display:grid;grid-template-columns:1fr 290px;gap:28px;margin-top:20px;align-items:start}
.words{background:#faf5ea;border-left:3px solid var(--g);border-radius:4px;padding:12px 14px}
.words small{display:block;color:var(--mute);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;font-weight:600}
.words b{font-weight:600}
.sum td{padding:6px 0}
.sum .t td{border-top:2px solid var(--md);padding-top:10px;font:700 19px 'Cormorant Garamond',Georgia,serif;color:var(--md)}
.sum .minus td:last-child{color:var(--ok)}
.tax{margin-top:22px;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.tax td,.tax th{padding:8px 12px;text-align:left}
.tax th{background:#faf5ea;font:600 10.5px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.tax td{border-top:1px solid #f0e8d6}
.foot{margin-top:26px;padding-top:16px;border-top:1px dashed var(--line);display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;color:var(--mute);font-size:12px}
.foot p{margin:0 0 3px}
.thanks{font:600 20px 'Cormorant Garamond',Georgia,serif;color:var(--m);text-align:right}
.actions{max-width:820px;margin:0 auto 30px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.btn{border:1px solid var(--m);background:var(--m);color:#fff;border-radius:9px;padding:10px 20px;font:600 14px Inter,sans-serif;cursor:pointer;text-decoration:none}
.btn.ghost{background:#fff;color:var(--m)}
@media(max-width:640px){.head,.body{padding:22px 18px}.doc{text-align:left}.meta{grid-template-columns:1fr}.under{grid-template-columns:1fr}.thanks{text-align:left}.items{font-size:12.5px}.items th,.items td{padding:9px 6px}}
@page{size:A4;margin:12mm}
@media print{.head{padding:20px 30px}.body{padding:20px 30px 22px}.meta{margin-bottom:16px}.items td{padding:9px 12px}.tax{margin-top:16px}.foot{margin-top:18px}body{background:#fff}.sheet{margin:0;box-shadow:none;border-radius:0;max-width:none}.actions{display:none}}
`;

export async function onRequest({ env, params }) {
  const o = await env.DB.prepare('select * from orders where ref=?').bind(params.ref).first();
  if (!o) return new Response('Invoice not found', { status: 404 });
  const b = biz(env), items = JSON.parse(o.items), d = new Date(o.created.replace(' ', 'T') + 'Z');
  const y = d.getUTCFullYear(), after = d.getUTCMonth() > 2, fy = `${after ? y : y - 1}-${String((after ? y + 1 : y) % 100).padStart(2, '0')}`;
  const no = `INV/${fy}/${String(o.id).padStart(5, '0')}`;
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const rate = +(env.GST_RATE || 18), base = Math.round(o.total / (1 + rate / 100)), tax = o.total - base;
  const same = !!env.SELLER_STATE && env.SELLER_STATE.trim().toLowerCase() === String(o.state || '').trim().toLowerCase();
  const sub = items.reduce((a, i) => a + i.p * i.q, 0), [pay, cls] = payState(o), hsn = env.HSN || '';
  const taxRows = same
    ? `<tr><td>CGST @ ${rate / 2}%</td><td class="r">${inr(Math.floor(tax / 2) + (tax % 2))}</td></tr><tr><td>SGST @ ${rate / 2}%</td><td class="r">${inr(Math.floor(tax / 2))}</td></tr>`
    : `<tr><td>IGST @ ${rate}%</td><td class="r">${inr(tax)}</td></tr>`;
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Invoice ${esc(no)} | ${esc(b.name)}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"><style>${CSS}</style></head><body>
<div class="sheet"><div class="head"><div class="brand"><b>${esc(b.name.toUpperCase())}</b><span>TRADITION IN EVERY DROP</span><p>${esc(b.addr)}${b.gstin ? `<br>GSTIN: <b>${esc(b.gstin)}</b>` : ''}${b.email ? `<br>${esc(b.email)}` : ''}${b.phone ? ` · ${esc(b.phone)}` : ''}</p></div>
<div class="doc"><h1>TAX INVOICE</h1><strong>${esc(no)}</strong><p>Date: ${esc(date)}</p><p>Order: ${orderNo(o.id)}</p></div></div>
<div class="body"><div class="meta">
<div><h3>Billed &amp; shipped to</h3><p><b>${esc(o.name)}</b></p><p>${esc(o.addr)}${o.state ? '<br>' + esc(o.state) : ''}</p><p>${esc(o.phone)}${o.email ? '<br>' + esc(o.email) : ''}</p></div>
<div><h3>Payment</h3><p>${esc(METHOD[o.method] || o.method)}</p>${o.pay_ref ? `<p><small>Ref: ${esc(o.pay_ref)}</small></p>` : ''}<span class="badge ${cls}">${esc(pay)}</span></div>
<div><h3>Supply</h3><p>Place of supply:<br><b>${esc(o.state || '-')}</b></p>${o.track ? `<p style="margin-top:6px">Tracking no.:<br><b>${esc(o.track)}</b></p>` : ''}</div></div>
<table class="items"><tr><th style="width:34px">#</th><th>Item</th>${hsn ? '<th class="c">HSN</th>' : ''}<th class="c">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr>
${items.map((i, k) => `<tr><td>${k + 1}</td><td>${esc(i.n)}</td>${hsn ? `<td class="c">${esc(hsn)}</td>` : ''}<td class="c">${i.q}</td><td class="r nowrap">${inr(i.p)}</td><td class="r nowrap">${inr(i.p * i.q)}</td></tr>`).join('')}</table>
<div class="under"><div class="words"><small>Amount in words</small><b>${words(o.total)}</b></div>
<table class="sum"><tr><td>Subtotal</td><td class="r">${inr(sub)}</td></tr>
${o.discount ? `<tr class="minus"><td>Coupon ${esc(o.coupon)}</td><td class="r">−${inr(o.discount)}</td></tr>` : ''}${o.prepaid_off ? `<tr class="minus"><td>Online payment discount</td><td class="r">−${inr(o.prepaid_off)}</td></tr>` : ''}
<tr><td>Shipping</td><td class="r">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr class="t"><td>Total</td><td class="r">${inr(o.total)}</td></tr></table></div>
<table class="tax"><tr><th>Tax breakup (included in the total)</th><th class="r">Amount</th></tr><tr><td>Taxable value</td><td class="r">${inr(base)}</td></tr>${taxRows}</table>
<div class="foot"><div><p><b>Notes</b></p><p>All prices are in Indian rupees and include GST.</p><p>Returns and replacements follow our refund policy.</p><p>This is a computer-generated invoice and needs no signature.</p></div><div class="thanks">Thank you for shopping with us.<br><small style="font:400 12px Inter,sans-serif;color:#7a6c5d">${b.hours ? esc(b.hours) : ''}</small></div></div></div></div>
<div class="actions"><button class="btn" onclick="print()">Print / save as PDF</button><a class="btn ghost" href="/order/${esc(o.ref)}">Back to order</a></div></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
}
