// Order confirmation page. The order ref is an unguessable UUID; no address is shown here.
import { esc, inr } from '../../lib/util.js';
import { orderNo } from '../../lib/site.js';
import { page, notFound } from '../../lib/layout.js';
import { carrierName, trackLink } from '../../lib/ship.js';

const MSG = {
  placed: ['Thank you, your order is confirmed', 'We will pack it shortly and pay on delivery.'],
  paid: ['Thank you, payment received', 'Your order is confirmed and will be packed shortly.'],
  shipped: ['Your order is on its way', ''],
  delivered: ['Delivered', 'We hope you love it.'],
  pending: ['Waiting for payment', 'If you completed payment it can take a minute to confirm. Refresh this page shortly.'],
  expired: ['Payment not completed', 'This order expired because payment was not completed. Your cart is still saved, so you can try again.'],
  cancelled: ['Order cancelled', '']
};

export async function onRequest(ctx) {
  const o = await ctx.env.DB.prepare('select * from orders where ref=?').bind(ctx.params.ref).first();
  if (!o) return notFound(ctx, 'Order');
  const items = JSON.parse(o.items), [h, sub] = MSG[o.status] || [o.status, ''];
  const fresh = Date.now() - Date.parse(String(o.created).replace(' ', 'T') + 'Z') < 3 * 3600e3; // only a just-placed order counts as a Purchase for ads
  const done = ['placed', 'paid', 'shipped', 'delivered'].includes(o.status);
  return page(ctx, {
    title: `Order ${orderNo(o.id)} | Itraveda`, desc: 'Order confirmation', noindex: true,
    body: `<section class="wrap narrow pad center"${done ? ` data-order-done data-ref="${esc(o.ref)}" data-total="${o.total}" data-ids="${items.map(i => +i.id).join(',')}" data-n="${items.reduce((a, i) => a + i.q, 0)}" data-new="${fresh ? 1 : 0}"` : ''}><h1>${esc(h)}</h1><p>${esc(sub)}</p><p class="ordno">Order <b>${orderNo(o.id)}</b></p>
<div class="box left"><table class="tbl">${items.map(i => `<tr><td>${esc(i.n)} × ${i.q}</td><td class="r">${inr(i.p * i.q)}</td></tr>`).join('')}${o.discount ? `<tr><td>Coupon ${esc(o.coupon)}</td><td class="r">−${inr(o.discount)}</td></tr>` : ''}${o.wallet_used ? `<tr><td>Itraveda Wallet</td><td class=\"r\">−${inr(o.wallet_used)}</td></tr>` : ''}${o.prepaid_off ? `<tr><td>Online payment discount</td><td class="r">−${inr(o.prepaid_off)}</td></tr>` : ''}<tr><td>Shipping</td><td class="r">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr class="tot"><td>Total (${o.method === 'cod' ? 'pay on delivery' : esc(o.method)})</td><td class="r">${inr(o.total)}</td></tr></table></div>${o.track || o.carrier ? `<div class=\"box left track-box\" data-track=\"${esc(o.ref)}\"><h3>Delivery tracking</h3><p>${o.carrier ? `Courier: <b>${esc(carrierName(o.carrier))}</b><br>` : ''}${o.track ? `Tracking number: <b>${esc(o.track)}</b>` : ''}${o.ship_status ? `<br>Status: <b>${esc(o.ship_status)}</b>` : ''}</p>${trackLink(o) ? `<p><a class=\"btn sm\" href=\"${esc(trackLink(o))}\" target=\"_blank\" rel=\"noopener\">Track on courier site</a></p>` : ''}<div class=\"scans\" aria-live=\"polite\"></div></div>` : ''}
<p><a class="btn ghost" href="/invoice/${esc(o.ref)}">View invoice</a> <a class="btn" href="/shop">Continue shopping</a></p></section>`
  });
}
