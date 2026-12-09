// Tax invoice: one template used for the page (/invoice/<ref>), for the file attached to the order email and for the verification page.
// No external fonts or images, so it opens fast, prints cleanly and works as an email attachment.
import { esc, inr, hmacHex, safeEq } from './util.js';
import { orderNo, biz, SITE } from './site.js';
import { qrSvg as qrRaw } from './qr.js';
const qrSvg = (...a) => { try { return qrRaw(...a); } catch { return ''; } }; // a very long site address must not break the invoice
import { SIGN_B64 } from './sign.js';
import { carrierName } from './ship.js';

const A = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const B = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = n => n < 20 ? A[n] : B[Math.floor(n / 10)] + (n % 10 ? ' ' + A[n % 10] : '');
const three = n => (n >= 100 ? A[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + two(n % 100);
export function words(n) { // amount in words, Indian system (lakh / crore)
  n = Math.round(n); if (!n) return 'Zero Rupees Only';
  const p = [], cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, rest = n % 1000;
  if (cr) p.push(three(cr) + ' Crore'); if (lk) p.push(two(lk) + ' Lakh'); if (th) p.push(two(th) + ' Thousand'); if (rest) p.push(three(rest));
  return 'Rupees ' + p.join(' ') + ' Only';
}
const METHOD = { cod: 'Cash on Delivery', razorpay: 'Online (Razorpay)', cashfree: 'Online (Cashfree)' };
export function payState(o) {
  if (['cancelled', 'expired'].includes(o.status)) return ['Cancelled', 'bad', false];
  if (o.method === 'cod') return o.status === 'delivered' ? ['Paid · Cash on Delivery', 'ok', true] : ['Payable on delivery', 'warn', false];
  return o.status === 'pending' ? ['Payment pending', 'warn', false] : ['Paid online', 'ok', true];
}

// ---- numbering and verification
const ist = o => new Date(new Date(String(o.created).replace(' ', 'T') + 'Z').getTime() + 19800000); // IST clock
export function invNo(o) { const d = ist(o), y = d.getUTCFullYear(), after = d.getUTCMonth() > 2; return `INV/${after ? y : y - 1}-${String((after ? y + 1 : y) % 100).padStart(2, '0')}/${String(o.id).padStart(5, '0')}`; }
// Verification code: a keyed hash of the invoice, so nobody can invent a valid one.
export const vcode = async (env, id) => (await hmacHex(env.JWT_SECRET || 'x', 'invoice|' + id)).slice(0, 10).toUpperCase();
export const vtoken = async (env, id) => `${id}-${await vcode(env, id)}`;
export async function checkToken(env, token) {
  const m = /^(\d{1,9})-([0-9A-Fa-f]{10})$/.exec(String(token || '').trim()); if (!m) return 0;
  return safeEq(m[2].toUpperCase(), await vcode(env, +m[1])) ? +m[1] : 0;
}

// ---- professional round stamp (blue ink, slightly tilted)
export function stamp(b) {
  const top = esc(b.legal.toUpperCase()), bottom = esc(`${b.city.toUpperCase()} · INDIA`);
  return `<svg class="stamp" viewBox="0 0 170 170" role="img" aria-label="Company stamp of ${esc(b.legal)}"><g fill="none" stroke="#1f3a93" transform="rotate(-9 85 85)">
<circle cx="85" cy="85" r="80" stroke-width="3"/><circle cx="85" cy="85" r="74" stroke-width="1"/><circle cx="85" cy="85" r="47" stroke-width="1.4"/>
<defs><path id="st" d="M85 85m-61 0a61 61 0 1 1 122 0"/><path id="sb" d="M85 85m-68 0a68 68 0 0 0 136 0"/></defs>
<text fill="#1f3a93" stroke="none" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${top.length > 20 ? 12.5 : 14.5}" letter-spacing="1.6"><textPath href="#st" startOffset="50%" text-anchor="middle">${top}</textPath></text>
<text fill="#1f3a93" stroke="none" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="11" letter-spacing="2.2"><textPath href="#sb" startOffset="50%" text-anchor="middle">${bottom}</textPath></text>
<polygon fill="#1f3a93" stroke="none" points="85,56 88.1,65.5 98,65.5 90,71.4 93,81 85,75.2 77,81 80,71.4 72,65.5 81.9,65.5"/>
<path d="M60 88h50" stroke-width="1.2"/><text x="85" y="101" fill="#1f3a93" stroke="none" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="11" letter-spacing="1.4">PROPRIETOR</text><path d="M60 106h50" stroke-width="1.2"/><text x="85" y="118" fill="#1f3a93" stroke="none" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="8.5" letter-spacing="1.2">AUTHORISED</text></g></svg>`;
}

const CSS = `
:root{--m:#6b1f2a;--md:#4a1219;--g:#b8893b;--ink:#1f1a14;--mute:#6f6254;--line:#e3d8c3;--soft:#faf6ec;--ok:#2f6b3f;--okbg:#e6f2e9;--warn:#8a5d0a;--warnbg:#fbf0d6;--err:#a3262f;--errbg:#fbe7e8;--serif:Georgia,'Times New Roman',serif;--sans:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}
*{box-sizing:border-box}body{margin:0;background:#ece6d8;color:var(--ink);font:13px/1.5 var(--sans);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{max-width:840px;margin:22px auto;background:#fff;border-radius:6px;box-shadow:0 8px 34px #4a121924;overflow:hidden}
.head{background:var(--md);color:#fff;padding:26px 32px;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;border-bottom:4px solid var(--g)}
.brand .nm{display:block;font:700 28px var(--serif);letter-spacing:.2em}.brand .lg{display:block;color:#e9d3a0;font-size:11.5px;letter-spacing:.06em;margin:2px 0 8px}
.brand p{margin:0;color:#ecdcdc;font-size:12px;max-width:330px}
.doc{text-align:right}.doc h1{margin:0;font:600 12px var(--sans);letter-spacing:.3em;color:#e9d3a0}.doc small{display:block;color:#d9c3c3;font-size:10.5px;letter-spacing:.08em;margin-top:2px}
.doc strong{display:block;font:700 24px var(--serif);margin:6px 0 4px}.doc p{margin:0;font-size:12px;color:#ecdcdc}
.body{padding:24px 32px 26px}
.meta{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:20px;margin-bottom:22px}
.meta h3{margin:0 0 5px;font:600 10px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}.meta p{margin:0 0 2px}.meta small{color:var(--mute)}
.badge{display:inline-block;border-radius:999px;padding:3px 12px;font-weight:600;font-size:11.5px;margin-top:4px}.badge.ok{background:var(--okbg);color:var(--ok)}.badge.warn{background:var(--warnbg);color:var(--warn)}.badge.bad{background:var(--errbg);color:var(--err)}
table{width:100%;border-collapse:collapse}
.items th{background:var(--soft);text-align:left;font:600 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute);padding:9px 10px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.items td{padding:10px;border-bottom:1px solid #efe7d4;vertical-align:top}.items .r,.tax .r,.sum .r{text-align:right}.items .c{text-align:center}.nowrap{white-space:nowrap}
.under{display:grid;grid-template-columns:1fr 280px;gap:26px;margin-top:18px;align-items:start}
.words{background:var(--soft);border-left:3px solid var(--g);border-radius:4px;padding:10px 13px;margin-bottom:12px}.words small{display:block;color:var(--mute);font-size:10px;letter-spacing:.12em;text-transform:uppercase;font-weight:600}
.notes{font-size:11.5px;color:var(--mute)}.notes p{margin:0 0 3px}
.sum td{padding:5px 0}.sum .minus td:last-child{color:var(--ok)}.sum .t td{border-top:2px solid var(--md);padding-top:9px;font:700 18px var(--serif);color:var(--md)}.sum .due td{font-weight:600;padding-top:4px}
.tax{margin-top:18px;border:1px solid var(--line);border-radius:6px;overflow:hidden}.tax th,.tax td{padding:7px 10px;text-align:left}.tax th{background:var(--soft);font:600 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}.tax td{border-top:1px solid #efe7d4}.tax .r,.tax th.r{text-align:right}
.auth{margin-top:22px;padding-top:16px;border-top:1px dashed var(--line);display:grid;grid-template-columns:1fr 1.15fr;gap:26px;align-items:end}
.verify{display:flex;gap:12px;align-items:center}.verify svg{flex:none;width:92px;height:92px;border:1px solid var(--line);border-radius:6px}.verify p{margin:0 0 2px;font-size:11.5px;color:var(--mute)}.verify b{color:var(--ink)}.verify .code{font:700 14px ui-monospace,Consolas,monospace;letter-spacing:.1em;color:var(--m)}.verify a{color:var(--m);word-break:break-all;font-size:11px}
.sign{position:relative;text-align:center;min-height:150px}.sign .for{font:600 12.5px var(--sans);margin:0}.sign .for b{letter-spacing:.04em}
.sign .area{position:relative;height:96px;margin:2px auto 0;max-width:260px}.sign img.sig{position:absolute;left:54%;top:16px;transform:translateX(-12%);height:54px;width:auto}.sign .stamp{position:absolute;left:3%;top:-4px;width:98px;height:98px;opacity:.88;mix-blend-mode:multiply}
.sign .who{border-top:1px solid var(--ink);padding-top:4px;max-width:260px;margin:0 auto;font-size:11.5px}.sign .who b{display:block;font-size:12.5px}
.fine{margin-top:14px;text-align:center;color:var(--mute);font-size:10.5px}
.actions{max-width:840px;margin:0 auto 28px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.btn{border:1px solid var(--m);background:var(--m);color:#fff;border-radius:9px;padding:10px 20px;font:600 14px var(--sans);cursor:pointer;text-decoration:none}.btn.ghost{background:#fff;color:var(--m)}
@media(max-width:680px){.head,.body{padding:20px 16px}.doc{text-align:left}.meta{grid-template-columns:1fr}.under{grid-template-columns:1fr}.auth{grid-template-columns:1fr}.items{font-size:12px}.items th,.items td{padding:8px 5px}.sheet{margin:0;border-radius:0}.sign{min-height:140px}}
@page{size:A4;margin:9mm}
@media print{body{background:#fff;font-size:12px}.sheet{margin:0;box-shadow:none;border-radius:0;max-width:none}.head{padding:18px 26px}.body{padding:16px 26px 18px}.meta{margin-bottom:12px}.items td{padding:7px 10px}.tax{margin-top:12px}.auth{margin-top:14px;break-inside:avoid}.actions{display:none}}
`;

export async function renderInvoice(env, o, { origin, standalone = false } = {}) {
  const b = biz(env), items = JSON.parse(o.items || '[]'), no = invNo(o), token = await vtoken(env, o.id), url = `${origin}/verify/${token}`;
  const date = ist(o).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const rate = +(env.GST_RATE || 18), base = Math.round(o.total / (1 + rate / 100)), tax = o.total - base, hsn = env.HSN || '';
  const same = !!env.SELLER_STATE && env.SELLER_STATE.trim().toLowerCase() === String(o.state || '').trim().toLowerCase();
  const sub = items.reduce((a, i) => a + i.p * i.q, 0), [pay, cls, paid] = payState(o);
  const taxCols = same ? `<th class="r">CGST ${rate / 2}%</th><th class="r">SGST ${rate / 2}%</th>` : `<th class="r">IGST ${rate}%</th>`;
  const taxVals = same ? `<td class="r">${inr(Math.floor(tax / 2) + (tax % 2))}</td><td class="r">${inr(Math.floor(tax / 2))}</td>` : `<td class="r">${inr(tax)}</td>`;
  const addrLines = o.addr1 ? [o.addr1, o.addr2, [o.city, o.pin].filter(Boolean).join(' - ')].filter(Boolean) : [o.addr];
  const sig = standalone ? `data:image/png;base64,${SIGN_B64}` : '/signature.png';
  const courier = o.carrier ? carrierName(o.carrier) : '';
  const body = `<div class="sheet"><div class="head"><div class="brand"><b class="nm">${esc(b.name.toUpperCase())}</b><span class="lg">${esc(b.legal)} (Proprietor) · Tradition in every drop</span><p>${esc(b.addr)}${b.gstin ? `<br>GSTIN: <b>${esc(b.gstin)}</b>` : ''}${b.email ? `<br>${esc(b.email)}` : ''}${b.phone ? ` · ${esc(b.phone)}` : ''}</p></div>
<div class="doc"><h1>TAX INVOICE</h1><small>ORIGINAL FOR RECIPIENT</small><strong>${esc(no)}</strong><p>Date: ${esc(date)}</p><p>Order: ${orderNo(o.id)}</p></div></div>
<div class="body"><div class="meta">
<div><h3>Billed &amp; shipped to</h3><p><b>${esc(o.name)}</b></p><p>${addrLines.map(esc).join('<br>')}${o.state ? '<br>' + esc(o.state) : ''}</p><p>${esc(o.phone)}${o.email ? '<br>' + esc(o.email) : ''}</p></div>
<div><h3>Payment</h3><p>${esc(METHOD[o.method] || o.method)}</p>${o.pay_ref ? `<p><small>Ref: ${esc(o.pay_ref)}</small></p>` : ''}<span class="badge ${cls}">${esc(pay)}</span></div>
<div><h3>Supply</h3><p>Place of supply:<br><b>${esc(o.state || '-')}</b></p>${o.track ? `<p style="margin-top:6px">${courier ? esc(courier) + ' · ' : ''}Tracking:<br><b>${esc(o.track)}</b></p>` : ''}</div></div>
<table class="items"><tr><th style="width:30px">#</th><th>Item</th>${hsn ? '<th class="c">HSN</th>' : ''}<th class="c">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr>
${items.map((i, k) => `<tr><td>${k + 1}</td><td>${esc(i.n)}</td>${hsn ? `<td class="c">${esc(hsn)}</td>` : ''}<td class="c">${i.q}</td><td class="r nowrap">${inr(i.p)}</td><td class="r nowrap">${inr(i.p * i.q)}</td></tr>`).join('')}</table>
<div class="under"><div><div class="words"><small>Amount in words</small><b>${words(o.total)}</b></div><div class="notes"><p><b>Terms</b></p><p>All prices are in Indian rupees and include GST.</p><p>Damaged in transit? Tell us within ${esc(SITE.returnWindow)} of delivery with an unboxing photo. Returns and replacements follow our refund policy.</p></div></div>
<table class="sum"><tr><td>Subtotal</td><td class="r">${inr(sub)}</td></tr>${o.discount ? `<tr class="minus"><td>Coupon ${esc(o.coupon)}</td><td class="r">−${inr(o.discount)}</td></tr>` : ''}${o.wallet_used ? `<tr class="minus"><td>Itraveda Wallet</td><td class="r">−${inr(o.wallet_used)}</td></tr>` : ''}${o.prepaid_off ? `<tr class="minus"><td>Online payment discount</td><td class="r">−${inr(o.prepaid_off)}</td></tr>` : ''}
<tr><td>Shipping</td><td class="r">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr class="t"><td>Total</td><td class="r">${inr(o.total)}</td></tr><tr class="due"><td>${paid ? 'Amount paid' : cls === 'bad' ? 'Amount payable' : 'Balance due'}</td><td class="r">${cls === 'bad' ? inr(0) : paid ? inr(o.total) : inr(o.total)}</td></tr></table></div>
<table class="tax"><tr><th>HSN / description</th><th class="r">Taxable value</th>${taxCols}<th class="r">Total tax</th></tr><tr><td>${esc(hsn || 'Goods')} · prices include GST</td><td class="r">${inr(base)}</td>${taxVals}<td class="r">${inr(tax)}</td></tr></table>
<div class="auth"><div class="verify">${qrSvg(url, 92, '#1f1a14')}<div><p><b>Verify this invoice</b></p><p>Scan the QR code or open the link to confirm it is genuine.</p><p class="code">${esc(token)}</p><a href="${esc(url)}">${esc(url.replace(/^https?:\/\//, ''))}</a></div></div>
<div class="sign"><p class="for">For <b>${esc(b.legal.toUpperCase())}</b></p><div class="area">${stamp(b)}<img class="sig" src="${sig}" alt="Signature of the proprietor" width="114" height="54"></div><div class="who"><b>Proprietor</b>Authorised signatory</div></div></div>
<p class="fine">This is a computer-generated invoice. Its authenticity can be checked online with the QR code or verification link above.</p></div></div>`;
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Invoice ${esc(no)} | ${esc(b.name)}</title><style>${CSS}</style>`;
  const actions = standalone ? '' : `<div class="actions"><button class="btn" onclick="print()">Print / save as PDF</button><a class="btn ghost" href="${esc(url)}">Verify</a><a class="btn ghost" href="/order/${esc(o.ref)}">Back to order</a></div>`;
  return { no, token, url, html: `<!doctype html><html lang="en-IN"><head>${head}<link rel="icon" href="/favicon.svg" type="image/svg+xml"></head><body>${body}${actions}</body></html>` };
}

// The invoice as an email attachment (base64 of the standalone HTML file).
export async function invoiceAttachment(env, o, origin) {
  const r = await renderInvoice(env, o, { origin, standalone: true });
  const bytes = new TextEncoder().encode(r.html); let bin = ''; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { no: r.no, url: r.url, token: r.token, file: { filename: `Invoice-${r.no.replace(/\//g, '-')}.html`, content: btoa(bin) } };
}
