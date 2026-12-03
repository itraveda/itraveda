// Email bodies. Plain, inline-styled HTML so it works in every mail client.
import { esc, inr } from './util.js';
import { orderNo, SITE } from './site.js';

const BRAND = '#6b1f2a';
const wrap = (inner, foot = '') => `<div style="background:#f6f1ea;padding:24px 12px;font-family:Arial,sans-serif;color:#2b2118"><div style="max-width:560px;margin:auto;background:#ffffff;border:1px solid #e6dccd;border-radius:10px;overflow:hidden"><div style="background:${BRAND};padding:18px 24px;text-align:center"><span style="color:#f3e3c3;font-size:22px;letter-spacing:4px;font-weight:bold">ITRAVEDA</span><br><span style="color:#d9c9a8;font-size:12px">${esc(SITE.tagline)}</span></div><div style="padding:24px;line-height:1.55;font-size:15px">${inner}</div><div style="padding:14px 24px;background:#faf6f0;color:#888;font-size:12px;text-align:center">${foot}Itraveda, Lucknow. Need help? Just reply to this email.</div></div></div>`;
const btn = (href, label) => `<p style="margin:20px 0"><a href="${href}" style="background:${BRAND};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;display:inline-block;font-weight:bold">${label}</a></p>`;

// Sign-up / password-reset code
export const otpMail = (code, purpose) => wrap(`<p style="margin-top:0">${purpose === 'reset' ? 'Use this code to reset your password:' : 'Use this code to verify your email and finish creating your account:'}</p><p style="font-size:32px;letter-spacing:8px;margin:18px 0;text-align:center"><b>${esc(code)}</b></p><p>It is valid for 10 minutes. Please do not share it with anyone.</p><p style="color:#888;font-size:13px">If you did not ask for this code, you can safely ignore this email.</p>`);

export const welcomeMail = (name, origin) => wrap(`<p style="margin-top:0">Hi ${esc(String(name || '').split(' ')[0] || 'there')}, welcome to Itraveda!</p><p>Your account is ready. You can now track your orders, save your wishlist and check out faster.</p>${btn(origin + '/shop', 'Start shopping')}`);

export const passwordChangedMail = (origin) => wrap(`<p style="margin-top:0">Your Itraveda password was just changed.</p><p>If this was you, no action is needed. If it was not you, reset your password again at once at <a href="${origin}/account">${origin}/account</a> and write to us.</p>`);

const rows = o => JSON.parse(o.items).map(i => `<tr><td style="border-bottom:1px solid #eee">${esc(i.n)} × ${i.q}</td><td align="right" style="border-bottom:1px solid #eee">${inr(i.p * i.q)}</td></tr>`).join('');

const adj = o => (o.discount ? `<tr><td>Coupon${o.coupon ? ' ' + esc(o.coupon) : ''}</td><td align="right">−${inr(o.discount)}</td></tr>` : '') + (o.prepaid_off ? `<tr><td>Online payment discount</td><td align="right">−${inr(o.prepaid_off)}</td></tr>` : '');

// Order confirmation to the customer (sent when a COD order is placed, or when an online payment is confirmed)
export const customerOrderMail = (o, origin) => wrap(`<p style="margin-top:0;font-size:18px"><b>Thank you, ${esc(String(o.name || '').split(' ')[0])}! Your order is confirmed.</b></p><p>Order number: <b>${orderNo(o.id)}</b></p><table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse">${rows(o)}${adj(o)}<tr><td>Shipping</td><td align="right">${o.ship ? inr(o.ship) : 'Free'}</td></tr><tr><td style="border-top:2px solid #2b2118"><b>Total</b></td><td align="right" style="border-top:2px solid #2b2118"><b>${inr(o.total)}</b></td></tr></table><p style="background:#faf6f0;padding:10px 12px;border-radius:6px">${o.method === 'cod' ? `<b>Cash on delivery.</b> Please keep ${inr(o.total)} ready when the parcel arrives.` : '<b>Payment received online.</b> Thank you!'}</p><p><b>Delivering to</b><br>${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.addr)}${o.state ? ', ' + esc(o.state) : ''}</p><p>We pack your order in ${SITE.processingDays} working days. Delivery usually takes ${SITE.deliveryDays} working days. We will email you the tracking number when it ships.</p>${btn(origin + '/order/' + o.ref, 'View your order')}<p style="font-size:13px"><a href="${origin}/invoice/${o.ref}">Download invoice</a></p>`);

export const adminOrderMail = (o, origin) => wrap(`<p style="margin-top:0">New order <b>${orderNo(o.id)}</b> · ${inr(o.total)} · ${esc(o.method)}</p><table width="100%" cellpadding="4">${rows(o)}${adj(o)}</table><p>${esc(o.name)} · ${esc(o.phone)} · ${esc(o.email || 'no email')}<br>${esc(o.addr)}, ${esc(o.state)}</p>${btn(origin + '/admin.html', 'Open admin')}`);

export const shippedMail = (o, origin) => wrap(`<p style="margin-top:0;font-size:18px"><b>Good news, your order has shipped.</b></p><p>Order <b>${orderNo(o.id)}</b> is on its way.${o.track ? ` Tracking number: <b>${esc(o.track)}</b>.` : ''}</p>${btn(origin + '/order/' + o.ref, 'View your order')}`);
