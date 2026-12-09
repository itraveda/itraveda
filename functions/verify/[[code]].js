// Invoice verification: /verify/<number>-<code> (the QR code on every invoice) or /verify to type the code in.
// Shows only what a buyer, bank or accountant needs to confirm the invoice is genuine; no address or phone number.
import { esc, inr } from '../../lib/util.js';
import { biz, orderNo } from '../../lib/site.js';
import { page } from '../../lib/layout.js';
import { checkToken, invNo, payState } from '../../lib/invoice.js';

const mask = s => String(s || '').trim().split(/\s+/).map(w => w[0] + '•'.repeat(Math.max(1, Math.min(5, w.length - 1)))).join(' ');

export async function onRequest(ctx) {
  const { env, request, params } = ctx, b = biz(env), url = new URL(request.url);
  let code = [].concat(params.code || [])[0] || url.searchParams.get('c') || '';
  if (!params.code && code) return Response.redirect(url.origin + '/verify/' + encodeURIComponent(code.trim()), 302);
  const form = `<form class="box" action="/verify" method="get"><label>Verification code<input name="c" placeholder="e.g. 12-A1B2C3D4E5" required maxlength="40" autocomplete="off" autocapitalize="characters"></label><button class="btn">Verify invoice</button><p class="fine">The code is printed under the QR code on your invoice.</p></form>`;
  let inner = '', status = 200;
  if (!code) inner = `<h1>Verify an invoice</h1><p class="lead-s">Check that an invoice was really issued by ${esc(b.legal)} (${esc(b.name)}).</p>${form}`;
  else {
    const id = await checkToken(env, code), o = id && await env.DB.prepare('select id,name,total,status,created,items,method from orders where id=?').bind(id).first();
    if (!o) { status = 404; inner = `<h1>We could not verify this invoice</h1><div class="box" style="border-left:4px solid #a3262f"><p><b>This code does not match any invoice we issued.</b> Please check that you copied it fully. If you still doubt the invoice, contact us before paying or accepting it.</p></div>${form}`; }
    else {
      const [pay, cls] = payState(o), bad = cls === 'bad', d = new Date(String(o.created).replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
      inner = `<h1>${bad ? 'Invoice cancelled' : 'Genuine invoice'}</h1><div class="box" style="border-left:4px solid ${bad ? '#a3262f' : '#2f6b3f'}"><p style="margin-top:0"><b>${bad ? 'This invoice was issued but the order has been cancelled.' : '✓ This invoice was issued by ' + esc(b.legal) + ' (' + esc(b.name) + ').'}</b></p>
<table class="tbl"><tr><td>Invoice number</td><td class="r"><b>${esc(invNo(o))}</b></td></tr><tr><td>Order</td><td class="r">${orderNo(o.id)}</td></tr><tr><td>Date</td><td class="r">${esc(d)}</td></tr><tr><td>Billed to</td><td class="r">${esc(mask(o.name))}</td></tr><tr><td>Items</td><td class="r">${JSON.parse(o.items).reduce((a, i) => a + i.q, 0)}</td></tr><tr><td>Invoice value</td><td class="r"><b>${inr(o.total)}</b></td></tr><tr><td>Payment</td><td class="r">${esc(pay)}</td></tr>${b.gstin ? `<tr><td>Seller GSTIN</td><td class="r">${esc(b.gstin)}</td></tr>` : ''}</table></div><p class="fine">Compare these details with the invoice you hold. For more help contact ${esc(b.email || 'us')}.</p>`;
    }
  }
  const r = await page(ctx, { title: 'Verify invoice | Itraveda', desc: 'Verify an Itraveda invoice', noindex: true, path: '/verify', body: `<section class="wrap narrow pad">${inner}</section>` });
  return status === 200 ? r : new Response(r.body, { status, headers: r.headers });
}
