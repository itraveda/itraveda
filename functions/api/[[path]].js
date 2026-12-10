import { J, mail, mailOn, hashPw, checkPw, sign, verify, hmacHex, safeEq, emailOk, cleanPhone, phoneOk, strongPw, rand6, esc, colorOk } from '../../lib/util.js';
import { SITE, RETIRED_COUPONS, siteOrigin, orderNo, prepaidOff } from '../../lib/site.js';
import { getSettings, n as sn, on as son } from '../../lib/settings.js';
import * as W from '../../lib/wallet.js';
import { phoneError, nameError, lineError, cityError, pinError, pinLookup, sameState } from '../../lib/address.js';
import { trackLink, srTrack, orderStatusFor, carrierName, httpUrl } from '../../lib/ship.js';
import { ADMIN2, ROUTES2 } from '../../lib/admin2.js';
import { invoiceAttachment } from '../../lib/invoice.js';
import { otpMail, welcomeMail, passwordChangedMail, customerOrderMail, adminOrderMail, shippedMail, restockMail } from '../../lib/mails.js';

const STATUSES = ['pending', 'placed', 'paid', 'shipped', 'delivered', 'cancelled', 'expired'];
const OK_STATUS = "('paid','placed','shipped','delivered')";
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const cfBase = env => env.CF_ENV === 'sandbox' ? 'https://sandbox.cashfree.com/pg' : 'https://api.cashfree.com/pg';
const cfHeaders = env => ({ 'x-client-id': env.CF_ID, 'x-client-secret': env.CF_SECRET, 'x-api-version': '2023-08-01' });
// Ad-tracking parameters saved by the browser (utm_*, campaign_id, ad_id ...). Only these keys are kept.
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'adset_id', 'ad_id', 'fbclid'];
const cleanUtm = u => {
  if (!u || typeof u !== 'object') return '';
  const o = {}; for (const k of UTM_KEYS) { const v = clean(u[k], 120); if (v) o[k] = v; }
  return Object.keys(o).length ? JSON.stringify(o) : '';
};
const rzpAuth = env => 'Basic ' + btoa(env.RZP_KEY + ':' + env.RZP_SECRET);

export async function onRequest(context) {
  const { request: rq, env } = context, url = new URL(rq.url);
  const path = url.pathname.replace(/^\/api\//, '').replace(/\/$/, ''), key = rq.method + ' ' + path;
  if (!env.DB) return J({ error: 'Database is not connected' }, 500);
  if (!env.JWT_SECRET) return J({ error: 'JWT_SECRET is not set' }, 500);
  const tk = (rq.headers.get('authorization') || '').slice(7);
  const c = {
    rq, env, url, D: env.DB, S: env.JWT_SECRET, ip: rq.headers.get('cf-connecting-ip') || 'x', origin: siteOrigin(env, rq),
    wait: p => context.waitUntil ? context.waitUntil(p.catch(() => {})) : p.catch(() => {}),
    body: async () => { try { const b = await rq.json(); return b && typeof b === 'object' ? b : {}; } catch { return {}; } },
    me: tk ? await verify(tk, env.JWT_SECRET) : null
  };
  try {
    if (c.me) { // a token issued before the last password change, or for a deleted user, is no longer valid
      let u; try { u = await c.D.prepare('select role,pw_at from users where id=?').bind(c.me.id).first(); } catch { u = await c.D.prepare('select role from users where id=?').bind(c.me.id).first(); }
      if (!u || (u.pw_at || 0) > (c.me.iat || 0)) c.me = null; else c.me.role = u.role;
    }
    const h = ROUTES[key];
    if (h) return await h(c);
    if (path.startsWith('admin/')) {
      const a = ADMIN[key.replace('admin/', '')];
      if (!a) return J({ error: 'Not found' }, 404);
      if (c.me?.role !== 'admin') return J({ error: 'auth' }, 401); // c.me.role was re-read from the database above
      return await a(c);
    }
    return J({ error: 'Not found' }, 404);
  } catch (e) {
    console.log('api error', key, String(e && e.stack || e));
    return J({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

// ---------------------------------------------------------------- helpers
// Rate limit in ONE atomic statement: two requests at the same moment can no longer both slip under the limit, and each check costs one query, not two.
async function limit(c, k, max, sec) {
  const now = Date.now(), r = await c.D.prepare('insert into rl(k,n,exp) values(?,1,?) on conflict(k) do update set n=case when rl.exp<=? then 1 else rl.n+1 end, exp=case when rl.exp<=? then excluded.exp else rl.exp end returning n')
    .bind(k, now + sec * 1000, now, now).first();
  return r ? r.n <= max : true;
}
const TOO_MANY = () => J({ error: 'Too many attempts. Please wait a little and try again.' }, 429);

async function human(c, b) {
  if (!c.env.TURNSTILE_SECRET || !c.env.TURNSTILE_SITEKEY) return true; // both keys are needed; with only one set the page cannot show the check, so it is skipped instead of locking everyone out
  try {
    const f = new FormData();
    f.append('secret', c.env.TURNSTILE_SECRET); f.append('response', b.ts || ''); f.append('remoteip', c.ip);
    return !!(await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f })).json()).success;
  } catch { return false; }
}
const SEC_FAIL = () => J({ error: 'Security check failed. Please refresh and try again.' }, 400);
const lowerEmail = e => String(e || '').trim().toLowerCase();
const GENDERS = ['male', 'female', 'other'];
async function setPw(D, id, pw) {
  const h = await hashPw(pw);
  try { await D.prepare('update users set pw=?,pw_at=? where id=?').bind(h, Date.now(), id).run(); }
  catch { await D.prepare('update users set pw=? where id=?').bind(h, id).run(); } // database not yet on migrate_v9
}
// Date of birth as YYYY-MM-DD: must be a real date, customer must be 13 to 110 years old (change 13 below if you want a different minimum).
const dobOk = s => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  if (isNaN(d) || d.toISOString().slice(0, 10) !== s) return false;
  const age = (Date.now() - d.getTime()) / 31557600000;
  return age >= 13 && age <= 110;
};

// ---------------------------------------------------------------- OTP
async function otpSend(c) {
  const b = await c.body(), email = lowerEmail(b.email), purpose = b.purpose === 'reset' ? 'reset' : 'signup';
  if (!emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
  if (!await human(c, b)) return SEC_FAIL();
  if (!mailOn(c.env)) return purpose === 'signup' ? J({ ok: 1, skip: 1 }) : J({ error: 'Password reset by email is not set up yet. Please contact us.' }, 503);
  if (!await limit(c, 'otp:' + email, 5, 3600) || !await limit(c, 'otpip:' + c.ip, 20, 3600)) return TOO_MANY();
  const user = await c.D.prepare('select id from users where lower(email)=?').bind(email).first();
  if (purpose === 'signup' && user) return J({ error: 'This email is already registered. Please sign in.' }, 400);
  if (purpose === 'reset' && !user) return J({ ok: 1 }); // do not reveal which emails exist
  const code = rand6(), hash = await hmacHex(c.S, `${email}|${purpose}|${code}`);
  await c.D.prepare('insert into otps(email,purpose,hash,exp,tries) values(?,?,?,?,0) on conflict(email,purpose) do update set hash=excluded.hash,exp=excluded.exp,tries=0').bind(email, purpose, hash, Date.now() + 6e5).run();
  if (!await mail(c.env, { to: email, subject: `${code} is your Itraveda ${purpose === 'reset' ? 'password reset' : 'verification'} code`, html: otpMail(code, purpose) })) return J({ error: 'We could not send the email right now. Please try again in a few minutes.' }, 502);
  return J({ ok: 1 });
}
async function otpCheck(c, email, purpose, code) {
  const r = await c.D.prepare('select hash,exp,tries from otps where email=? and purpose=?').bind(email, purpose).first();
  if (!r || r.exp < Date.now() || r.tries >= 5) return false;
  if (!safeEq(await hmacHex(c.S, `${email}|${purpose}|${String(code || '').trim()}`), r.hash)) {
    await c.D.prepare('update otps set tries=tries+1 where email=? and purpose=?').bind(email, purpose).run();
    return false;
  }
  await c.D.prepare('delete from otps where email=? and purpose=?').bind(email, purpose).run();
  return true;
}

// ---------------------------------------------------------------- back-in-stock alerts
// The table is created on first use, so no database step is needed (migrate_v14.sql does the same thing).
let alertsReady = false;
async function ensureAlerts(D) {
  if (alertsReady) return;
  await D.prepare('CREATE TABLE IF NOT EXISTS stock_alerts(email TEXT, product_id INT, created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(email,product_id))').run();
  alertsReady = true;
}
// Called by Admin when a product that was sold out has stock again: one email to each person waiting, then they are removed from the list.
async function notifyRestock(c, id) {
  try {
    if (!mailOn(c.env)) return; // nothing is sent or deleted until email is set up
    await ensureAlerts(c.D);
    const { results } = await c.D.prepare('select a.email,p.name,p.size,p.slug from stock_alerts a join products p on p.id=a.product_id where a.product_id=? and p.active=1 and p.stock>0 order by a.created limit 100').bind(id).all();
    if (!results.length) return;
    await c.D.batch(results.map(r => c.D.prepare('delete from stock_alerts where email=? and product_id=?').bind(r.email, id)));
    c.wait(Promise.all(results.map(r => { const title = r.name + (r.size ? ' ' + r.size : ''); return mail(c.env, { to: r.email, subject: `${title} is back in stock | Itraveda`, html: restockMail(title, c.origin + '/product/' + r.slug) }); })));
  } catch (e) { console.log('restock alerts', String(e)); }
}

// ---------------------------------------------------------------- coupons
// A retired code (RETIRED_COUPONS in lib/site.js, e.g. ITRA100) is removed from the database together with its grants and use rows. Past orders keep the name.
async function purgeRetired(D) {
  for (const code of RETIRED_COUPONS) {
    await D.prepare('delete from coupon_uses where code=?').bind(code).run();
    await D.prepare('delete from coupon_grants where code=?').bind(code).run();
    await D.prepare('delete from coupons where code=?').bind(code).run();
  }
}
async function couponCheck(c, code, sub) {
  const D = c.D, code2 = String(code || '').trim().toUpperCase();
  if (!code2) return { disc: 0 };
  const bad = { err: 'This coupon code is not valid' };
  if (RETIRED_COUPONS.includes(code2)) { c.wait(purgeRetired(D)); return bad; }
  // Secret ₹1 payment-test coupon (Admin -> Settings). The coupon row is made on first use, as a private coupon that takes nothing off by itself:
  // the ₹1 total is worked out in createOrder, so if the test is switched off or the code is changed, the old row can never give a discount.
  const S0 = await getSettings(c.env), testCode = String(S0.test_code || '').toUpperCase(), isTest = !!testCode && code2 === testCode;
  if (isTest && !son(S0, 'test_on')) return bad;
  if (isTest) await D.prepare('insert or ignore into coupons(code,pct,flat,min,active,private,peruser,maxuse) values(?,0,0,0,1,1,0,0)').bind(code2).run();
  const cp = await D.prepare('select * from coupons where code=? and active=1').bind(code2).first();
  if (!cp) return bad;
  // secret coupon (ITRAVEDA25): works only for accounts you added in Admin -> Coupons. Everyone else sees the same "not valid" message.
  if (cp.private && !(c.me && await D.prepare('select 1 from coupon_grants where code=? and user_id=?').bind(cp.code, c.me.id).first())) return bad;
  if ((cp.newonly || cp.peruser) && !c.me) return { err: 'Please sign in to use this coupon' };
  if (cp.newonly && (await D.prepare("select count(*) n from orders where user_id=? and status not in ('cancelled','expired')").bind(c.me.id).first()).n) return { err: 'This coupon is only for your first order' };
  if (cp.peruser && await D.prepare('select 1 from coupon_uses where code=? and user_id=?').bind(cp.code, c.me.id).first()) return { err: 'You have already used this coupon' };
  if (cp.expires && cp.expires < new Date().toISOString().slice(0, 10)) return { err: 'This coupon has expired' };
  if (cp.maxuse && cp.used >= cp.maxuse) return { err: 'This coupon has been fully used' };
  if (sub < cp.min) return { err: `Add items worth ₹${cp.min} or more to use this coupon` };
  if (isTest) return { cp, disc: Math.max(0, sub - 1), test: 1 }; // the whole order costs ₹1: no shipping, wallet or online discount (see createOrder)
  const S = await getSettings(c.env), cap = Math.min(cp.maxoff || Infinity, sn(S, 'max_off') || Infinity);
  const off = cp.flat ? cp.flat : Math.floor(sub * cp.pct / 100);
  return { cp, disc: Math.max(0, Math.min(sub, off, cap)) };
}

// ---------------------------------------------------------------- orders / payment
async function markPaid(c, col, val, payRef) {
  const o = await c.D.prepare(`select * from orders where ${col}=?`).bind(val).first();
  if (!o || !['pending', 'expired'].includes(o.status)) return;
  const r = await c.D.prepare("update orders set status='paid',pay_ref=coalesce(?,pay_ref) where id=? and status in ('pending','expired')").bind(payRef || null, o.id).run();
  if (!r.meta.changes) return; // another request already handled it
  if (o.status === 'expired') {
    for (const i of JSON.parse(o.items)) await c.D.prepare('update products set stock=max(stock-?,0) where id=?').bind(i.q, i.id).run();
    if (o.coupon && o.discount) { // releaseOrder gave the coupon use back when the order expired; take it again
      await c.D.prepare('update coupons set used=used+1 where code=?').bind(o.coupon).run();
      if (o.user_id) await c.D.prepare('insert or ignore into coupon_uses(code,user_id,order_id) values(?,?,?)').bind(o.coupon, o.user_id, o.id).run();
    }
    if (o.wallet_used && o.user_id) { const t = await W.debit(c.D, o.user_id, o.wallet_used, { kind: 'spend', note: 'Order ' + orderNo(o.id) + ' (late payment)', orderId: o.id }); if (t) await c.D.prepare('update orders set wallet_take=? where id=?').bind(JSON.stringify(t), o.id).run(); }
  }
  await rewardReferrer(c, o.user_id);
  await notifyOrder(c, { ...o, status: 'paid' });
}
// 'first_order' mode: the person who referred this customer is paid when this customer's first order is confirmed.
async function rewardReferrer(c, uid) {
  if (!uid) return;
  try {
    const S = await getSettings(c.env); if (!son(S, 'wallet_on') || !son(S, 'ref_on') || S.ref_when !== 'first_order') return;
    const u = await c.D.prepare('select referred_by from users where id=?').bind(uid).first(); if (!u?.referred_by) return;
    await refPay(c, S, u.referred_by, uid);
  } catch (e) { console.log('referral reward', String(e)); }
}
// Pays the referrer once per friend, within their cap.
async function refPay(c, S, refId, friendId) {
  const r = await c.D.prepare('select wallet_off from users where id=?').bind(refId).first(); if (!r || r.wallet_off) return 0;
  const done = (await c.D.prepare("select count(*) n from wallet_once where user_id=? and reason like 'ref:%'").bind(refId).first()).n;
  if (done >= sn(S, 'ref_cap')) return 0;
  return W.creditOnce(c.D, refId, 'ref:' + friendId, sn(S, 'ref_bonus'), { kind: 'referral', note: 'Referral reward: your friend joined Itraveda', months: sn(S, 'ref_months') });
}
async function notifyOrder(c, o) {
  // The invoice goes to the customer's email with the confirmation (as an attachment, plus links to view and verify it).
  let inv = null; try { const full = await c.D.prepare('select * from orders where id=?').bind(o.id).first(); if (full) { o = { ...o, ...full }; inv = await invoiceAttachment(c.env, full, c.origin); } } catch (e) { console.log('invoice build failed', String(e)); }
  c.wait(Promise.all([
    mail(c.env, { to: o.email, subject: `Order confirmed: ${orderNo(o.id)} | Itraveda`, html: customerOrderMail(o, c.origin, inv), attachments: inv ? [inv.file] : undefined }),
    mail(c.env, { to: c.env.ADMIN_EMAIL, subject: `New order ${orderNo(o.id)} · ₹${o.total}`, html: adminOrderMail(o, c.origin), replyTo: o.email || undefined })
  ]));
}
// Cancelled / expired / failed order: put back stock, the coupon use and the wallet money it was holding.
async function releaseOrder(c, o) {
  const items = JSON.parse(o.items || '[]');
  await restock(c.D, items);
  for (const id of new Set(items.map(i => i.id))) await notifyRestock(c, id); // stock came back (cancelled or expired order): tell anyone waiting
  if (o.coupon && o.discount) await c.D.prepare('update coupons set used=max(used-1,0) where code=?').bind(o.coupon).run();
  if (o.id) await c.D.prepare('delete from coupon_uses where order_id=?').bind(o.id).run();
  if (o.wallet_used && o.user_id) { let t = []; try { t = JSON.parse(o.wallet_take || '[]'); } catch { /* none */ } await W.restore(c.D, o.user_id, t, o.id); await c.D.prepare("update orders set wallet_take='' where id=?").bind(o.id).run(); }
}
async function restock(D, items) { for (const i of items) await D.prepare('update products set stock=stock+? where id=?').bind(i.q, i.id).run(); }

async function expire(c) {
  if (Math.random() < 0.05) { const t = Date.now(); await c.D.prepare('delete from rl where exp<?').bind(t).run(); await c.D.prepare('delete from otps where exp<?').bind(t).run(); } // housekeeping
  const { results } = await c.D.prepare("select id,ref,user_id,method,pay_id,items,coupon,discount,wallet_used,wallet_take from orders where status='pending' and method!='cod' and created<datetime('now','-30 minutes') limit 20").all();
  for (const x of results) {
    try {
      let paid = false;
      if (x.method === 'cashfree' && c.env.CF_ID) paid = (await (await fetch(`${cfBase(c.env)}/orders/${x.ref}`, { headers: cfHeaders(c.env) })).json()).order_status === 'PAID';
      else if (x.method === 'razorpay' && c.env.RZP_KEY && x.pay_id) paid = (await (await fetch('https://api.razorpay.com/v1/orders/' + x.pay_id, { headers: { authorization: rzpAuth(c.env) } })).json()).status === 'paid';
      if (paid) { await markPaid(c, 'ref', x.ref); continue; }
    } catch { continue; } // gateway unreachable: leave it pending, try next time
    const r = await c.D.prepare("update orders set status='expired' where id=? and status='pending'").bind(x.id).run();
    if (r.meta.changes) await releaseOrder(c, x);
  }
}

async function createOrder(c) {
  const { env, D } = c, b = await c.body();
  await expire(c);
  if (!await human(c, b)) return SEC_FAIL();
  if (!await limit(c, 'order:' + c.ip, 15, 3600)) return TOO_MANY();
  // ---- delivery details: separate fields (the same ones a courier / Shiprocket needs) with sensible rules
  const name = clean(b.name, 80), phone = cleanPhone(b.phone), state = clean(b.state, 40), city = clean(b.city, 60), pin = clean(b.pin, 6);
  let line1 = clean(b.line1, 150), line2 = clean(b.line2, 120);
  if (!line1 && b.addr) { line1 = clean(b.addr, 250); } // older clients sent one address box
  const bad = nameError(name) || phoneError(phone) || lineError(line1) || (b.city !== undefined || b.pin !== undefined ? cityError(city) || pinError(pin) : '');
  if (bad) return J({ error: bad }, 400);
  let email = lowerEmail(b.email);
  if (email && !emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
  // Signed-in customer who left the email box empty: send the confirmation to their account email.
  if (!email && c.me) email = lowerEmail((await D.prepare('select email from users where id=?').bind(c.me.id).first())?.email);
  if (!state) return J({ error: 'Please select your state' }, 400);
  if (pin) { // the pin must exist and belong to the chosen state (skipped quietly if the India Post directory is unreachable)
    const pl = await pinLookup(pin);
    if (pl?.bad) return J({ error: `Pin code ${pin} was not found. Please check it.` }, 400);
    if (pl?.state && !sameState(pl.state, state)) return J({ error: `Pin code ${pin} belongs to ${pl.state}, not ${state}. Please correct the state or pin code.` }, 400);
  }
  const addr = [line1, line2, city && pin ? `${city} - ${pin}` : ''].filter(Boolean).join(', ');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 20) return J({ error: 'Your cart is empty' }, 400);
  const method = ['cod', 'razorpay', 'cashfree'].includes(b.method) ? b.method : 'cod';
  if (method === 'razorpay' && !(env.RZP_KEY && env.RZP_SECRET) || method === 'cashfree' && !(env.CF_ID && env.CF_SECRET)) return J({ error: 'This payment method is not available right now' }, 400);

  const want = new Map();
  for (const i of b.items) { if (!i || typeof i !== 'object') continue; const id = +i.id, q = Math.max(1, Math.min(10, +i.q | 0)); if (id) want.set(id, Math.min(10, (want.get(id) || 0) + q)); }
  const ids = [...want.keys()];
  const { results: ps } = await D.prepare(`select * from products where active=1 and price>0 and id in (${ids.map(() => '?').join()})`).bind(...ids).all();
  if (ps.length !== ids.length) return J({ error: 'An item in your cart is no longer available. Please review your cart.' }, 400);
  let sub = 0; const items = [];
  for (const p of ps) { const q = want.get(p.id); if (p.stock < q) return J({ error: `Only ${Math.max(p.stock, 0)} left of ${p.name}${p.size ? ' ' + p.size : ''}` }, 400); sub += p.price * q; items.push({ id: p.id, n: p.name + (p.size ? ' ' + p.size : ''), q, p: p.price }); }
  const { cp, disc = 0, err, test = 0 } = await couponCheck(c, b.coupon, sub);
  if (err) return J({ error: err }, 400);
  // ---- Itraveda Wallet: up to wallet_pct % of the order after the coupon; coupon + wallet never above max_off
  const S = await getSettings(env), uid = c.me?.id || null;
  let wantWallet = 0;
  if (b.wallet && uid && son(S, 'wallet_on') && !test) {
    const u = await D.prepare('select wallet_off from users where id=?').bind(uid).first();
    if (u && !u.wallet_off) wantWallet = W.walletUse(S, await W.balance(D, uid), sub - disc, disc);
  }
  // Free shipping is judged before the wallet and the online-payment discount, so neither can take the order below the free-shipping line.
  const ship = test || sub - disc >= SITE.freeShipOver ? 0 : SITE.shipFee, off = test ? 0 : prepaidOff(sub - disc - wantWallet, method), total = sub - disc - wantWallet - off + ship, ref = crypto.randomUUID(), utm = cleanUtm(b.utm);

  // claim the coupon atomically so its max-use limit and its once-per-customer rule can never be beaten; released again if the order fails
  let claimed = 0, usesRow = 0;
  if (disc) {
    const r = await D.prepare('update coupons set used=used+1 where code=? and (maxuse=0 or used<maxuse)').bind(cp.code).run();
    if (!r.meta.changes) return J({ error: 'This coupon has been fully used' }, 400);
    claimed = 1;
    if (cp.peruser && uid) {
      const u = await D.prepare('insert or ignore into coupon_uses(code,user_id,order_id) values(?,?,0)').bind(cp.code, uid).run();
      if (!u.meta.changes) { await D.prepare('update coupons set used=max(used-1,0) where code=?').bind(cp.code).run(); return J({ error: 'You have already used this coupon' }, 400); }
      usesRow = 1;
    }
  }
  const unuse = async () => { if (claimed) await D.prepare('update coupons set used=max(used-1,0) where code=?').bind(cp.code).run(); if (usesRow) await D.prepare('delete from coupon_uses where code=? and user_id=? and order_id=0').bind(cp.code, uid).run(); };
  // reserve stock atomically (never goes below zero), undo on any failure
  const taken = [];
  for (const i of items) {
    const r = await D.prepare('update products set stock=stock-? where id=? and stock>=?').bind(i.q, i.id, i.q).run();
    if (!r.meta.changes) { await restock(D, taken); await unuse(); return J({ error: `${i.n} just sold out. Please review your cart.` }, 400); }
    taken.push(i);
  }
  // take the wallet money (one conditional update per lot, so two orders at once cannot spend the same rupees)
  let takes = [];
  if (wantWallet) {
    takes = await W.debit(D, uid, wantWallet, { kind: 'spend', note: 'Order payment' });
    if (!takes) { await restock(D, taken); await unuse(); return J({ error: 'Your wallet balance changed. Please review your order total.' }, 409); }
  }
  let id;
  try {
    const r = await D.prepare('insert into orders(ref,user_id,name,phone,email,addr,items,ship,total,method,status,discount,coupon,state,prepaid_off,utm,wallet_used,wallet_take,addr1,addr2,city,pin) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(ref, uid, name, phone, email, addr, JSON.stringify(items), ship, total, method, method === 'cod' ? 'placed' : 'pending', disc, disc ? cp.code : '', state, off, utm, wantWallet, JSON.stringify(takes), line1, line2, city, pin).run();
    id = r.meta.last_row_id;
  } catch (e) { await restock(D, taken); await unuse(); if (takes.length) await W.restore(D, uid, takes, 0); throw e; }
  if (usesRow) await D.prepare('update coupon_uses set order_id=? where code=? and user_id=? and order_id=0').bind(id, cp.code, uid).run();
  if (wantWallet) await D.prepare("update wallet_tx set order_id=?,note=? where id=(select max(id) from wallet_tx where user_id=? and kind='spend' and order_id=0)").bind(id, 'Order ' + orderNo(id), uid).run();
  const fail = async msg => { await D.prepare("update orders set status='cancelled' where id=?").bind(id).run(); await releaseOrder(c, { id, user_id: uid, items: JSON.stringify(items), coupon: disc ? cp.code : '', discount: disc, wallet_used: wantWallet, wallet_take: JSON.stringify(takes) }); return J({ error: msg }, 502); };

  if (method === 'cod') { await notifyOrder(c, { id, ref, name, phone, email, addr, state, items: JSON.stringify(items), ship, total, method, discount: disc, coupon: disc ? cp.code : '', wallet_used: wantWallet }); await rewardReferrer(c, uid); return J({ ref }); }
  try {
    if (method === 'razorpay') {
      const x = await (await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { authorization: rzpAuth(env), 'content-type': 'application/json' }, body: JSON.stringify({ amount: total * 100, currency: 'INR', receipt: ref.slice(0, 30) }) })).json();
      if (!x.id) return fail('Could not start the payment. Please try again or choose another method.');
      await D.prepare('update orders set pay_id=? where id=?').bind(x.id, id).run();
      return J({ ref, key: env.RZP_KEY, oid: x.id, amount: total * 100 });
    }
    const x = await (await fetch(cfBase(env) + '/orders', { method: 'POST', headers: { ...cfHeaders(env), 'content-type': 'application/json' }, body: JSON.stringify({ order_id: ref, order_amount: total, order_currency: 'INR', customer_details: { customer_id: 'c' + id, customer_phone: phone, customer_name: name, customer_email: email || 'guest@' + new URL(c.origin).hostname }, order_meta: { return_url: c.origin + '/api/cf?ref=' + ref } }) })).json();
    if (!x.payment_session_id) return fail('Could not start the payment. Please try again or choose another method.');
    return J({ ref, session: x.payment_session_id, mode: env.CF_ENV === 'sandbox' ? 'sandbox' : 'production' });
  } catch { return fail('Payment service is unreachable. Please try again.'); }
}

// ---------------------------------------------------------------- public routes
const ROUTES = {
  'GET products': async c => J((await c.D.prepare('select id,slug,name,name_hi,tagline,category,scent,price,mrp,stock,img,grp,size from products where active=1 and price>0').all()).results, 200, { 'cache-control': 'public,max-age=60' }),

  // ---- Itraveda Wallet + referral (signed-in customer)
  'GET wallet': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    const S = await getSettings(c.env), u = await c.D.prepare('select id,name,ref_code,wallet_off from users where id=?').bind(c.me.id).first();
    if (!u) return J({ error: 'auth' }, 401);
    const code = await W.ensureRefCode(c.D, u), [lots, tx, friends, prior, cpn] = await Promise.all([
      W.lots(c.D, u.id), c.D.prepare('select delta,kind,note,order_id,created from wallet_tx where user_id=? order by id desc limit 30').bind(u.id).all(),
      c.D.prepare("select count(*) n from wallet_once where user_id=? and reason like 'ref:%'").bind(u.id).first(),
      c.D.prepare("select count(*) n from orders where user_id=? and status not in ('cancelled','expired')").bind(u.id).first(),
      c.D.prepare("select code,pct from coupons where code='NEW10' and active=1 and newonly=1 and private=0").first()
    ]);
    const used = cpn && !prior.n ? !(await c.D.prepare('select 1 from coupon_uses where code=? and user_id=?').bind(cpn.code, u.id).first()) : false;
    return J({ on: son(S, 'wallet_on') && !u.wallet_off, frozen: !!u.wallet_off, balance: lots.reduce((a, l) => a + l.left, 0), lots: lots.map(l => ({ left: l.left, exp: l.exp, kind: l.kind })), tx: tx.results,
      pct: sn(S, 'wallet_pct'), maxOff: sn(S, 'max_off'), refOn: son(S, 'ref_on'), refCode: code, refBonus: sn(S, 'ref_bonus'), friends: friends.n, refCap: sn(S, 'ref_cap'), newOffer: used ? { code: cpn.code, pct: cpn.pct } : null });
  },
  // pin code -> city and state (India Post directory), used to fill the address in one step
  'GET pincode': async c => {
    const pin = c.url.searchParams.get('pin') || '';
    if (pinError(pin)) return J({ error: 'Enter a valid 6-digit pin code' }, 400);
    if (!await limit(c, 'pin:' + c.ip, 60, 3600)) return TOO_MANY();
    const r = await pinLookup(pin);
    return r?.bad ? J({ error: 'This pin code was not found' }, 404) : r ? J({ state: r.state, city: r.city, area: r.area }, 200, { 'cache-control': 'public,max-age=86400' }) : J({ unknown: 1 });
  },
  // tracking for the order page / app: stored carrier details plus live scans when Shiprocket is connected
  'GET track': async c => {
    if (!await limit(c, 'trk:' + c.ip, 60, 3600)) return TOO_MANY();
    const o = await c.D.prepare('select id,status,track,carrier,track_url,ship_status from orders where ref=?').bind(c.url.searchParams.get('ref') || '').first();
    if (!o) return J({ error: 'Order not found' }, 404);
    let live = null; if (o.track && String(o.carrier || '').startsWith('shiprocket') && c.env.SR_EMAIL) { try { live = await srTrack(c.env, o.track); } catch { /* stored details are still shown */ } }
    return J({ status: o.status, carrier: carrierName(o.carrier), awb: o.track || '', link: trackLink(o), shipStatus: live?.status || o.ship_status || '', etd: live?.etd || '', activities: live?.activities || [] }, 200, { 'cache-control': 'public,max-age=120' });
  },
  // Shiprocket webhook: Shiprocket -> Settings -> API -> Webhooks, URL https://yourdomain/api/sr-webhook, token = SR_WEBHOOK_TOKEN
  'POST sr-webhook': async c => {
    if (!c.env.SR_WEBHOOK_TOKEN || !safeEq(c.rq.headers.get('x-api-key') || '', c.env.SR_WEBHOOK_TOKEN)) return J({ error: 'auth' }, 401);
    const e = await c.body(), awb = clean(e.awb, 40), st = clean(e.current_status, 60);
    if (!awb) return J({ ok: 1 });
    const o = await c.D.prepare('select * from orders where track=?').bind(awb).first();
    if (!o) return J({ ok: 1 });
    const next = orderStatusFor(st);
    await c.D.prepare('update orders set ship_status=? where id=?').bind(st, o.id).run();
    if (next && ['placed', 'paid', 'shipped'].includes(o.status) && next !== o.status) {
      await c.D.prepare('update orders set status=? where id=?').bind(next, o.id).run();
      if (next === 'shipped') c.wait(mail(c.env, { to: o.email, subject: `Your Itraveda order ${orderNo(o.id)} has shipped`, html: shippedMail({ ...o, status: next }, c.origin) }));
    }
    return J({ ok: 1 });
  },
  ...ROUTES2,
  'GET config': async c => J({ ts: c.env.TURNSTILE_SITEKEY || '' }, 200, { 'cache-control': 'public,max-age=300' }),

  'GET me': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    const u = await c.D.prepare('select id,email,name,role,gender,dob from users where id=?').bind(c.me.id).first();
    return u ? J(u) : J({ error: 'auth' }, 401);
  },
  'GET my-orders': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    return J((await c.D.prepare('select id,ref,total,status,created,items,track,carrier,track_url,ship_status,wallet_used from orders where user_id=? order by id desc limit 100').bind(c.me.id).all()).results.map(o => ({ ...o, no: orderNo(o.id), carrierName: carrierName(o.carrier), link: trackLink(o) })));
  },

  'POST profile': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    const b = await c.body(), name = clean(b.name, 60), gender = String(b.gender || '').toLowerCase(), dob = String(b.dob || '').trim();
    if (name.length < 2) return J({ error: 'Please enter your name' }, 400);
    if (!GENDERS.includes(gender)) return J({ error: 'Please select your gender' }, 400);
    if (!dobOk(dob)) return J({ error: 'Please enter a valid date of birth' }, 400);
    await c.D.prepare('update users set name=?,gender=?,dob=? where id=?').bind(name, gender, dob, c.me.id).run();
    return J({ ok: 1, name });
  },
  'POST password': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    if (!await limit(c, 'pw:' + c.me.id, 8, 900)) return TOO_MANY();
    const b = await c.body(), u = await c.D.prepare('select id,email,pw,role from users where id=?').bind(c.me.id).first();
    if (!u || !await checkPw(String(b.current || ''), u.pw)) return J({ error: 'Your current password is wrong' }, 400);
    if (!strongPw(b.password)) return J({ error: 'Password needs 8+ characters with at least one letter and one number' }, 400);
    await setPw(c.D, u.id, b.password);
    c.wait(mail(c.env, { to: u.email, subject: 'Your Itraveda password was changed', html: passwordChangedMail(c.origin) }));
    return J({ ok: 1, token: await sign({ id: u.id, role: u.role }, c.S) }); // other devices are signed out, this one stays signed in
  },
  'POST otp': otpSend,
  'POST signup': async c => {
    const b = await c.body(), email = lowerEmail(b.email), name = clean(b.name, 60);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, 'signup:' + c.ip, 10, 3600)) return TOO_MANY();
    if (!emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
    const gender = String(b.gender || '').toLowerCase(), dob = String(b.dob || '').trim();
    if (name.length < 2) return J({ error: 'Please enter your name' }, 400);
    if (!GENDERS.includes(gender)) return J({ error: 'Please select your gender' }, 400);
    if (!dobOk(dob)) return J({ error: 'Please enter a valid date of birth (you must be at least 13 years old)' }, 400);
    if (!strongPw(b.password)) return J({ error: 'Password needs 8+ characters with at least one letter and one number' }, 400);
    const S = await getSettings(c.env), walletOn = son(S, 'wallet_on');
    // referral code (optional): checked before the account is made, so a typo is told to the customer instead of silently ignored
    let ref = null; const refCode = clean(b.ref, 20).toUpperCase().replace(/\s/g, '');
    if (refCode) {
      if (!walletOn || !son(S, 'ref_on')) return J({ error: 'Referral codes are not active right now. Please clear the referral box.' }, 400);
      ref = await W.findReferrer(c.D, refCode);
      if (!ref) return J({ error: 'This referral code is not valid. Check it or clear the box.' }, 400);
      if (ref.email === email) return J({ error: 'You cannot use your own referral code' }, 400);
    }
    let verified = false;
    if (mailOn(c.env)) {
      if (!await otpCheck(c, email, 'signup', b.code)) return J({ error: 'The code is wrong or expired. Request a new one.' }, 400);
      verified = true;
    }
    if (await c.D.prepare('select 1 from users where lower(email)=?').bind(email).first()) return J({ error: 'This email is already registered. Please sign in.' }, 400);
    // Only an email-verified sign-up can become admin.
    const role = verified && c.env.ADMIN_EMAIL && email === lowerEmail(c.env.ADMIN_EMAIL) ? 'admin' : 'user';
    const pwh = await hashPw(b.password), sip = (await hmacHex(c.S, 'ip|' + c.ip)).slice(0, 16); let r;
    try { r = await c.D.prepare("insert into users(email,name,pw,role,gender,dob,created,sip,referred_by) values(?,?,?,?,?,?,datetime('now'),?,?)").bind(email, name, pwh, role, gender, dob, sip, ref ? ref.id : 0).run(); }
    catch { r = await c.D.prepare('insert into users(email,name,pw,role,gender,dob) values(?,?,?,?,?,?)').bind(email, name, pwh, role, gender, dob).run(); }
    const uid = r.meta.last_row_id; let bonus = 0, bonusExp = '';
    try {
      await W.ensureRefCode(c.D, { id: uid, name });
      // ONE reward of Rs 100 for the new account: the referral bonus if a friend's code was used, otherwise the signup bonus - never both.
      // A single internet connection gets the bonus on only a few accounts per day (stops bonus farming).
      if (walletOn && await limit(c, 'bonus:' + c.ip, Math.max(1, sn(S, 'bonus_ip_limit')), 86400)) {
        if (ref) {
          const months = sn(S, 'ref_months'), amt = sn(S, 'ref_bonus');
          if (await W.creditOnce(c.D, uid, 'signup', amt, { kind: 'referral', note: `Referral bonus (code ${ref.ref_code})`, months })) { bonus = amt; bonusExp = W.expAt(months); }
          if (S.ref_when !== 'first_order') await refPay(c, S, ref.id, uid);
        } else if (sn(S, 'signup_bonus') > 0) {
          const months = sn(S, 'bonus_months'), amt = sn(S, 'signup_bonus');
          if (await W.creditOnce(c.D, uid, 'signup', amt, { kind: 'signup', note: 'Welcome bonus', months })) { bonus = amt; bonusExp = W.expAt(months); }
        }
      }
    } catch (e) { console.log('signup bonus failed', String(e)); }
    c.wait(mail(c.env, { to: email, subject: 'Welcome to Itraveda', html: welcomeMail(name, c.origin) }));
    return J({ token: await sign({ id: uid, role }, c.S), user: { email, name, role }, bonus, bonusExp });
  },
  'POST login': async c => {
    const b = await c.body(), email = lowerEmail(b.email);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, `login:${c.ip}:${email}`, 8, 900) || !await limit(c, 'loginip:' + c.ip, 60, 900) || !await limit(c, 'loginmail:' + email, 30, 900)) return TOO_MANY();
    const u = await c.D.prepare('select * from users where lower(email)=?').bind(email).first();
    if (!u) { await hashPw(String(b.password || '').slice(0, 100)); return J({ error: 'Wrong email or password' }, 401); } // same work as a real check, so timing does not reveal which emails exist
    if (!await checkPw(String(b.password || '').slice(0, 100), u.pw)) return J({ error: 'Wrong email or password' }, 401);
    return J({ token: await sign({ id: u.id, role: u.role }, c.S), user: { email: u.email, name: u.name, role: u.role } });
  },
  // Admin password recovery WITHOUT email. Works only when ADMIN_RESET_KEY (16+ characters) is set in Cloudflare -> Variables and Secrets.
  // It resets the password of the admin account, and if the account of ADMIN_EMAIL exists but is not an admin yet, makes it one.
  'POST admin-reset': async c => {
    const b = await c.body(), email = lowerEmail(b.email), rk = String(c.env.ADMIN_RESET_KEY || '');
    if (rk.length < 16) return J({ error: 'Recovery key is not set up. Add ADMIN_RESET_KEY (16+ characters) in Cloudflare, then try again.' }, 503);
    if (!await limit(c, 'ark:' + c.ip, 5, 3600) || !await limit(c, 'arkall', 30, 3600)) return TOO_MANY();
    if (!strongPw(b.password)) return J({ error: 'Password needs 8+ characters with at least one letter and one number' }, 400);
    const u = await c.D.prepare('select id,role from users where lower(email)=?').bind(email).first();
    const okKey = safeEq(await hmacHex(c.S, 'ark|' + String(b.key || '').trim()), await hmacHex(c.S, 'ark|' + rk));
    const isOwner = !!c.env.ADMIN_EMAIL && email === lowerEmail(c.env.ADMIN_EMAIL);
    if (!okKey || !u || (u.role !== 'admin' && !isOwner)) return J({ error: 'Recovery key or email is wrong' }, 400);
    if (u.role !== 'admin') await c.D.prepare("update users set role='admin' where id=?").bind(u.id).run();
    await setPw(c.D, u.id, b.password);
    c.wait(mail(c.env, { to: email, subject: 'Your Itraveda password was changed', html: passwordChangedMail(c.origin) }));
    return J({ ok: 1 });
  },
  'POST reset': async c => {
    const b = await c.body(), email = lowerEmail(b.email);
    if (!strongPw(b.password)) return J({ error: 'Password needs 8+ characters with at least one letter and one number' }, 400);
    if (!await limit(c, 'reset:' + c.ip, 10, 3600)) return TOO_MANY();
    const u = await c.D.prepare('select id from users where lower(email)=?').bind(email).first();
    if (!u || !await otpCheck(c, email, 'reset', b.code)) return J({ error: 'The code is wrong or expired. Request a new one.' }, 400);
    await setPw(c.D, u.id, b.password);
    c.wait(mail(c.env, { to: email, subject: 'Your Itraveda password was changed', html: passwordChangedMail(c.origin) }));
    return J({ ok: 1 });
  },

  'POST coupon': async c => {
    if (!await limit(c, 'cpn:' + c.ip, 40, 3600)) return TOO_MANY();
    const b = await c.body(), { disc, err, test } = await couponCheck(c, b.code, Math.max(0, +b.subtotal || 0));
    return err ? J({ error: err }, 400) : J({ ok: 1, discount: disc, ...(test && { test: 1 }) });
  },
  'POST order': createOrder,
  'POST verify': async c => {
    const b = await c.body(), o = await c.D.prepare('select * from orders where ref=?').bind(String(b.ref || '')).first();
    if (o && o.method === 'razorpay' && c.env.RZP_SECRET && b.razorpay_payment_id && safeEq(await hmacHex(c.env.RZP_SECRET, o.pay_id + '|' + b.razorpay_payment_id), String(b.razorpay_signature || ''))) {
      await markPaid(c, 'ref', o.ref, b.razorpay_payment_id);
      return J({ ok: 1 });
    }
    return J({ error: 'Payment could not be verified' }, 400);
  },
  'POST rzp-webhook': async c => {
    const t = await c.rq.text();
    if (!c.env.RZP_WEBHOOK_SECRET || !safeEq(await hmacHex(c.env.RZP_WEBHOOK_SECRET, t), c.rq.headers.get('x-razorpay-signature') || '')) return J({ error: 'sig' }, 400);
    let e; try { e = JSON.parse(t); } catch { return J({ error: 'bad' }, 400); }
    const y = e.payload?.payment?.entity;
    if (e.event === 'payment.captured' && y) await markPaid(c, 'pay_id', y.order_id, y.id);
    return J({ ok: 1 });
  },
  'GET cf': async c => {
    const ref = c.url.searchParams.get('ref') || '';
    try {
      const x = await (await fetch(`${cfBase(c.env)}/orders/${encodeURIComponent(ref)}`, { headers: cfHeaders(c.env) })).json();
      if (x.order_status === 'PAID') await markPaid(c, 'ref', ref, x.cf_order_id ? String(x.cf_order_id) : null);
    } catch { /* the order page shows "waiting for payment" */ }
    return Response.redirect(c.origin + '/order/' + encodeURIComponent(ref), 302);
  },

  'POST review': async c => {
    const b = await c.body(), rating = +b.rating | 0, text = clean(b.text, 500);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, 'review:' + c.ip, 5, 3600)) return TOO_MANY();
    if (!(rating >= 1 && rating <= 5) || text.length < 5) return J({ error: 'Please give a rating and write a few words' }, 400);
    if (!await c.D.prepare('select 1 from products where id=? and active=1').bind(+b.product_id).first()) return J({ error: 'Product not found' }, 404);
    await c.D.prepare('insert into reviews(product_id,name,rating,text) values(?,?,?,?)').bind(+b.product_id, clean(b.name, 40) || 'Customer', rating, text).run();
    return J({ ok: 1 });
  },
  'POST notify-stock': async c => {
    const b = await c.body(), email = lowerEmail(b.email), pid = +b.product_id;
    if (!emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, 'notify:' + c.ip, 10, 3600)) return TOO_MANY();
    const p = await c.D.prepare('select stock from products where id=? and active=1').bind(pid).first();
    if (!p) return J({ error: 'Product not found' }, 404);
    if (p.stock > 0) return J({ ok: 1, instock: 1 });
    await ensureAlerts(c.D);
    if ((await c.D.prepare('select count(*) n from stock_alerts where product_id=?').bind(pid).first()).n >= 1000) return J({ error: 'Too many requests for this product right now. Please check back soon.' }, 429);
    await c.D.prepare('insert or ignore into stock_alerts(email,product_id) values(?,?)').bind(email, pid).run();
    return J({ ok: 1 });
  },
  'POST subscribe': async c => {
    const b = await c.body(), email = lowerEmail(b.email);
    if (!emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
    if (!await limit(c, 'sub:' + c.ip, 10, 3600)) return TOO_MANY();
    await c.D.prepare('insert or ignore into subscribers(email) values(?)').bind(email).run();
    return J({ ok: 1 });
  },
  'POST contact': async c => {
    const b = await c.body(), name = clean(b.name, 80), email = lowerEmail(b.email), message = clean(b.message, 1500), phone = cleanPhone(b.phone);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, 'contact:' + c.ip, 5, 3600)) return TOO_MANY();
    if (name.length < 2 || !emailOk(email) || message.length < 5) return J({ error: 'Please fill in your name, a valid email and a message' }, 400);
    await c.D.prepare('insert into messages(name,email,phone,message) values(?,?,?,?)').bind(name, email, phone, message).run();
    c.wait(mail(c.env, { to: c.env.ADMIN_EMAIL, subject: 'Itraveda contact: ' + name, html: `<p><b>${esc(name)}</b> · ${esc(email)} · ${esc(phone)}</p><p>${esc(message).replace(/\n/g, '<br>')}</p>`, replyTo: email }));
    return J({ ok: 1 });
  }
};

// ---------------------------------------------------------------- admin routes (role re-checked in the database)
// Photos go to R2 when it is connected; otherwise they are kept in the database (table img_store), so uploads work with no extra setup.
// The browser shrinks every photo before upload, so the database copy stays small. Serving is in functions/img/[key].js.
async function putPhoto(c, key, buf, type) {
  if (c.env.R2) { await c.env.R2.put(key, buf, { httpMetadata: { contentType: type } }); return; }
  if (buf.byteLength > 1300 * 1024) throw new Error('big');
  await c.D.prepare('create table if not exists img_store(k text primary key, type text, data text, created text default current_timestamp)').run();
  let bin = ''; const u8 = new Uint8Array(buf);
  for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  await c.D.prepare('insert or replace into img_store(k,type,data) values(?,?,?)').bind(key, type, btoa(bin)).run();
}
const PHOTO_TYPES = ['ai', 'benefits', 'white', 'other', 'real'];
const ADMIN = {
  'POST upload': async c => {
    const type = (c.rq.headers.get('content-type') || '').split(';')[0], ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type];
    if (!ext) return J({ error: 'Only JPG, PNG, WebP or GIF images are allowed' }, 400);
    const buf = await c.rq.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 5 * 1024 * 1024) return J({ error: 'Image must be under 5 MB' }, 400);
    if (!c.env.R2 && buf.byteLength > 1300 * 1024) return J({ error: 'This photo is too big to save without R2. Choose a smaller size or lower quality in the box below, then try again.' }, 400);
    // A small (sm, cards) or thumbnail (th) copy of a photo that was just uploaded: x-base = the id of the main photo.
    const base = c.rq.headers.get('x-base'), variant = c.rq.headers.get('x-variant');
    if (base || variant) {
      if (!/^p-[a-f0-9-]{36}$/.test(base || '') || !['sm', 'th'].includes(variant) || ext === 'gif' || buf.byteLength > 600 * 1024) return J({ error: 'Bad photo copy' }, 400);
      await putPhoto(c, `${base}-${variant}.${ext}`, buf, type);
      return J({ ok: 1 });
    }
    // Still images get a "p-" id: they come with -sm and -th copies. GIFs stay a single file.
    const k = (ext === 'gif' ? '' : 'p-') + crypto.randomUUID() + '.' + ext;
    await putPhoto(c, k, buf, type);
    return J({ url: '/img/' + k });
  },
  'GET stats': async c => {
    await expire(c);
    const q = s => c.D.prepare(s).first();
    return J({
      orders: (await q('select count(*) n from orders')).n,
      revenue: (await q(`select coalesce(sum(total),0) n from orders where status in ${OK_STATUS}`)).n,
      today: (await q("select count(*) n from orders where date(created)=date('now')")).n,
      pending: (await q("select count(*) n from orders where status in ('placed','paid')")).n,
      users: (await q('select count(*) n from users')).n,
      aov: (await q(`select coalesce(round(avg(total)),0) n from orders where status in ${OK_STATUS}`)).n,
      repeat: (await q(`select count(*) n from (select user_id from orders where user_id is not null and user_id>0 and status in ${OK_STATUS} group by user_id having count(*)>1)`)).n,
      products: (await q('select count(*) n from products where active=1')).n,
      subscribers: (await q('select count(*) n from subscribers')).n,
      days: (await c.D.prepare("select date(created) d,sum(total) t,count(*) c from orders where created>=date('now','-6 day') and status in " + OK_STATUS + ' group by d order by d').all()).results
    });
  },
  'GET orders': async c => J((await c.D.prepare('select * from orders order by id desc limit 200').all()).results),
  'GET products': async c => {
    const [p, t, hp, lk] = await Promise.all([c.D.prepare('select * from products order by id desc').all(), c.D.prepare('select url,type from photo_types').all().catch(() => ({ results: [] })), c.D.prepare('select key,img from hero_pick').all().catch(() => ({ results: [] })), (async () => { try { return await c.D.prepare('select key,color,why,hero,hero_pos from product_look').all(); } catch { return { results: [] }; } })()]);
    const ty = {}; for (const r of t.results) ty[r.url] = r.type;
    const lo = {}; for (const r of lk.results) lo[r.key] = { color: r.color, why: r.why, hero: r.hero, hero_pos: r.hero_pos }; for (const r of hp.results) (lo[r.key] ||= {}).hero_img = r.img;
    const bl = {}; try { for (const r of (await c.D.prepare('select key,en,hi from product_blurb').all()).results) bl[r.key] = { en: r.en, hi: r.hi }; } catch { /* table made by itraveda_all.sql */ }
    return J(p.results.map(r => { let im = []; try { im = JSON.parse(r.images || '[]'); } catch { /* none */ } const pt = {}; for (const u of im) if (ty[u]) pt[u] = ty[u]; return { ...r, ptypes: pt, look: lo[r.grp || r.slug] || null, blurb: bl[r.grp || r.slug] || null }; }));
  },
  'GET report': async c => {
    const t = {};
    for (const o of (await c.D.prepare(`select items from orders where status in ${OK_STATUS}`).all()).results) for (const i of JSON.parse(o.items)) { t[i.n] ||= { n: i.n, q: 0, t: 0 }; t[i.n].q += i.q; t[i.n].t += i.q * i.p; }
    return J(Object.values(t).sort((a, b) => b.t - a.t));
  },
  'GET coupons': async c => { await purgeRetired(c.D); return J((await c.D.prepare('select * from coupons').all()).results); },
  'GET reviews': async c => J((await c.D.prepare('select r.*,p.name pn from reviews r join products p on p.id=r.product_id where approved=0 order by r.id desc').all()).results),
  'GET customers': async c => J((await c.D.prepare(`select u.id,u.name,u.email,u.gender,u.dob,u.role,(select count(*) from orders o where o.user_id=u.id and o.status in ${OK_STATUS}) orders,(select coalesce(sum(total),0) from orders o where o.user_id=u.id and o.status in ${OK_STATUS}) spent from users u order by u.id desc limit 1000`).all()).results),
  'GET messages': async c => J((await c.D.prepare('select * from messages order by id desc limit 50').all()).results),
  'GET subscribers': async c => J((await c.D.prepare('select email,created from subscribers order by created desc').all()).results),

  'POST coupon': async c => {
    const b = await c.body(), code = clean(b.code, 30).toUpperCase().replace(/\s/g, ''), flat = Math.round(+b.flat) || 0, pct = flat ? 0 : Math.round(+b.pct);
    if (!code || !(flat ? flat >= 1 && flat <= 5000 : pct >= 1 && pct <= 100)) return J({ error: 'Enter a code and either a rupee amount (₹1–5000) or a percentage between 1 and 100' }, 400);
    if (RETIRED_COUPONS.includes(code)) return J({ error: `The code ${code} was removed for good. Please use a different code.` }, 400);
    await c.D.prepare('insert into coupons(code,pct,flat,min,active,expires,maxuse,newonly,peruser,maxoff,private) values(?,?,?,?,?,?,?,?,?,?,?) on conflict(code) do update set pct=excluded.pct,flat=excluded.flat,min=excluded.min,active=excluded.active,expires=excluded.expires,maxuse=excluded.maxuse,newonly=excluded.newonly,peruser=excluded.peruser,maxoff=excluded.maxoff,private=excluded.private')
      .bind(code, pct, flat, Math.max(0, +b.min || 0), b.active == 0 ? 0 : 1, /^\d{4}-\d\d-\d\d$/.test(b.expires || '') ? b.expires : '', Math.max(0, +b.maxuse || 0), b.newonly ? 1 : 0, b.peruser ? 1 : 0, Math.max(0, Math.round(+b.maxoff) || 0), b.private ? 1 : 0).run();
    return J({ ok: 1 });
  },
  'POST review': async c => {
    const b = await c.body();
    await c.D.prepare(b.ok ? 'update reviews set approved=1 where id=?' : 'delete from reviews where id=?').bind(+b.id).run();
    return J({ ok: 1 });
  },
  'POST order-status': async c => {
    const b = await c.body(), id = +b.id, old = await c.D.prepare('select * from orders where id=?').bind(id).first();
    if (!old) return J({ error: 'Order not found' }, 404);
    if (b.status != null && !STATUSES.includes(b.status)) return J({ error: 'Invalid status' }, 400);
    const st = b.status ?? old.status;
    if (['cancelled', 'expired'].includes(old.status) && st !== old.status) return J({ error: 'Cancelled or expired orders cannot be reopened. Ask the customer to order again.' }, 400);
    if (st === 'cancelled' && old.status !== 'cancelled') await releaseOrder(c, old);
    await c.D.prepare('update orders set status=?,track=? where id=?').bind(st, b.track != null ? clean(b.track, 60) : old.track, id).run();
    if (st === 'shipped' && old.status !== 'shipped') {
      const o = { ...old, status: st, track: b.track != null ? clean(b.track, 60) : old.track };
      c.wait(mail(c.env, { to: o.email, subject: `Your Itraveda order ${orderNo(o.id)} has shipped`, html: shippedMail(o, c.origin) }));
    }
    return J({ ok: 1 });
  },
  // Fast edit from the products table: only stock, price and MRP of one row.
  'POST product-quick': async c => {
    const b = await c.body(), id = +b.id, p = await c.D.prepare('select price,mrp,stock,active from products where id=?').bind(id).first();
    if (!p) return J({ error: 'Product not found' }, 404);
    const stock = b.stock == null ? p.stock : Math.round(+b.stock), price = b.price == null ? p.price : Math.round(+b.price), mrp = b.mrp == null ? p.mrp : Math.round(+b.mrp) || 0;
    if (!(stock >= 0) || !(price >= 0)) return J({ error: 'Numbers cannot be negative' }, 400);
    if (mrp && mrp < price) return J({ error: 'MRP cannot be lower than the selling price' }, 400);
    if (p.active && price <= 0) return J({ error: 'A live product needs a price above 0' }, 400);
    await c.D.prepare('update products set stock=?,price=?,mrp=? where id=?').bind(stock, price, mrp, id).run();
    if (p.active && p.stock <= 0 && stock > 0) await notifyRestock(c, id);
    return J({ ok: 1 });
  },
  'POST product': async c => {
    const b = await c.body(), slug = clean(b.slug, 80).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''), price = Math.round(+b.price), stock = Math.round(+b.stock), mrp = Math.round(+b.mrp) || 0, cost = Math.max(0, Math.round(+b.cost) || 0), pos = Math.round(+b.pos) || 0;
    let imgs = []; try { imgs = (Array.isArray(b.images) ? b.images : JSON.parse(b.images || '[]')).map(u => clean(u, 300)).filter(u => /^(\/(?:img|products)\/[\w.-]+|https?:\/\/[^\s"'<>]+)$/.test(u)).slice(0, 12); } catch { /* none */ }
    const mainImg = imgs[0] || clean(b.img, 300);
    if (!slug || !clean(b.name, 80) || !(price >= 0) || !(stock >= 0)) return J({ error: 'Name, slug, price and stock are required (numbers cannot be negative)' }, 400);
    if (mrp && mrp < price) return J({ error: 'MRP cannot be lower than the selling price (leave it 0 to hide the MRP)' }, 400);
    if (b.look && typeof b.look === 'object' && clean(b.look.color, 40) && !colorOk(clean(b.look.color, 40))) return J({ error: 'Look colour must be like #6b1f2a (6 letters or digits after #). Leave it empty for the default maroon.' }, 400);
    const active = b.active == 0 ? 0 : 1, before = b.id ? await c.D.prepare('select stock from products where id=?').bind(+b.id).first() : null;
    if (active && price <= 0) return J({ error: 'Set a price above 0 before turning a product on' }, 400);
    const a = [slug, clean(b.name, 80), clean(b.tagline, 160), clean(b.category, 60), price, stock, mainImg, clean(b.desc, 2000), active, clean(b.grp, 60), clean(b.size, 30), clean(b.name_hi, 80), clean(b.notes, 200), clean(b.intent, 160), clean(b.scent, 20), mrp, JSON.stringify(imgs), cost, pos];
    try {
      if (b.id) await c.D.prepare('update products set slug=?,name=?,tagline=?,category=?,price=?,stock=?,img=?,desc=?,active=?,grp=?,size=?,name_hi=?,notes=?,intent=?,scent=?,mrp=?,images=?,cost=?,pos=? where id=?').bind(...a, +b.id).run();
      else await c.D.prepare('insert into products(slug,name,tagline,category,price,stock,img,desc,active,grp,size,name_hi,notes,intent,scent,mrp,images,cost,pos) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...a).run();
    } catch (e) { return J({ error: /UNIQUE/i.test(String(e)) ? 'That slug is already used by another product' : 'Could not save the product' }, 400); }
    // Photo types (AI, benefits, white, other, real): saved per photo so Admin can place new photos in the standard order.
    if (b.types && typeof b.types === 'object') {
      const rows = imgs.filter(u => PHOTO_TYPES.includes(b.types[u])).map(u => c.D.prepare('insert into photo_types(url,type) values(?,?) on conflict(url) do update set type=excluded.type').bind(u, b.types[u]));
      if (rows.length) try { await c.D.batch(rows); } catch { /* the product itself is saved */ }
    }
    // Look (accent colour, hero switch, order, reason line): one row per size group, so every size of a fragrance shares it.
    if (b.look && typeof b.look === 'object') {
      const key = clean(b.grp, 60) || slug, color = clean(b.look.color, 7).toLowerCase(), why = clean(b.look.why, 90), hero = b.look.hero ? 1 : 0, hpos = Math.max(0, Math.min(99, Math.round(+b.look.hero_pos) || 0));
      try {
        if (!color && !why && !hero && !hpos) await c.D.prepare('delete from product_look where key=?').bind(key).run();
        else await c.D.prepare('insert into product_look(key,color,why,hero,hero_pos) values(?,?,?,?,?) on conflict(key) do update set color=excluded.color,why=excluded.why,hero=excluded.hero,hero_pos=excluded.hero_pos').bind(key, color, why, hero, hpos).run();
      } catch { /* the product itself is saved; the Look table is made by itraveda_all.sql */ }
    }
    // Short flip-card description in English and Hindi: one row per size group, so every size of a fragrance shares it.
    if (b.blurb && typeof b.blurb === 'object') {
      const key = clean(b.grp, 60) || slug, en = clean(b.blurb.en, 220), hi = clean(b.blurb.hi, 260);
      try {
        await c.D.prepare('create table if not exists product_blurb(key text primary key, en text default \'\', hi text default \'\')').run();
        if (!en && !hi) await c.D.prepare('delete from product_blurb where key=?').bind(key).run();
        else await c.D.prepare('insert into product_blurb(key,en,hi) values(?,?,?) on conflict(key) do update set en=excluded.en,hi=excluded.hi').bind(key, en, hi).run();
      } catch { /* the product itself is saved */ }
    }
    if (b.id && active && before && before.stock <= 0 && stock > 0) await notifyRestock(c, +b.id);
    return J({ ok: 1 });
  },
  ...ADMIN2
};
