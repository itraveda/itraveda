// Email bodies. Plain, inline-styled HTML so it works in every mail client.
import { esc, inr } from './util.js';
import { orderNo } from './site.js';

const wrap = (inner) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2b2118"><h2 style="color:#6b1f2a;letter-spacing:2px">ITRAVEDA</h2>${inner}<p style="color:#888;font-size:12px">Itraveda, Lucknow</p></div>`;

export const otpMail = (code, purpose) => wrap(`<p>Your ${purpose === 'reset' ? 'password reset' : 'sign-up'} code is:</p><p style="font-size:30px;letter-spacing:6px"><b>${esc(code)}</b></p><p>It is valid for 10 minutes. If you did not ask for it, ignore this email.</p>`);

const rows = o => JSON.parse(o.items).map(i => `<tr><td>${esc(i.n)} × ${i.q}</td><td align="right">${inr(i.p * i.q)}</td></tr>`).join('');

const adj = o => (o.discount ? `<tr><td>Coupon${o.coupon ? ' ' + esc(o.coupon) : ''}</td><td align="right">−${inr(o.discount)}</td></tr>` : '') + (o.prepaid_off ? `<tr><td>Online payment discount</td><td align="right">−${inr(o.prepaid_off)}</td></tr>` : '');

export const customerOrderMail = (o, origin) => wrap(`<p>Hi ${esc(o.name)}, thank you for your order <b>${orderNo(o.id)}</b>.</p><table width="100%" cellpadding="4">${rows(o)}${adj(o)}<tr><td>Shipping</td><td align="right">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr><td><b>Total (${o.method === 'cod' ? 'pay on delivery' : 'paid online'})</b></td><td align="right"><b>${inr(o.total)}</b></td></tr></table><p><a href="${origin}/order/${o.ref}">View your order</a> · <a href="${origin}/invoice/${o.ref}">Invoice</a></p>`);

export const adminOrderMail = (o, origin) => wrap(`<p>New order <b>${orderNo(o.id)}</b> · ${inr(o.total)} · ${esc(o.method)}</p><table width="100%" cellpadding="4">${rows(o)}${adj(o)}</table><p>${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.addr)}, ${esc(o.state)}</p>`);

export const shippedMail = (o, origin) => wrap(`<p>Good news, your order <b>${orderNo(o.id)}</b> has been shipped.${o.track ? ` Tracking number: <b>${esc(o.track)}</b>.` : ''}</p><p><a href="${origin}/order/${o.ref}">View your order</a></p>`);
