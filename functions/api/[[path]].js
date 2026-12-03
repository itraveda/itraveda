import { J, mail, mailOn, hashPw, checkPw, sign, verify, hmacHex, safeEq, emailOk, cleanPhone, phoneOk, strongPw, rand6, esc } from '../../lib/util.js';
import { SITE, siteOrigin, orderNo, prepaidOff } from '../../lib/site.js';
import { otpMail, welcomeMail, passwordChangedMail, customerOrderMail, adminOrderMail, shippedMail } from '../../lib/mails.js';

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
      const u = c.me && await c.D.prepare('select role from users where id=?').bind(c.me.id).first();
      if (u?.role !== 'admin') return J({ error: 'auth' }, 401);
      return await a(c);
    }
    return J({ error: 'Not found' }, 404);
  } catch (e) {
    console.log('api error', key, String(e && e.stack || e));
    return J({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

// ---------------------------------------------------------------- helpers
async function limit(c, k, max, sec) {
  const now = Date.now(), r = await c.D.prepare('select n,exp from rl where k=?').bind(k).first();
  if (r && r.exp > now) {
    if (r.n >= max) return false;
    await c.D.prepare('update rl set n=n+1 where k=?').bind(k).run();
    return true;
  }
  await c.D.prepare('insert into rl(k,n,exp) values(?,1,?) on conflict(k) do update set n=1,exp=excluded.exp').bind(k, now + sec * 1000).run();
  return true;
}
const TOO_MANY = () => J({ error: 'Too many attempts. Please wait a little and try again.' }, 429);

async function human(c, b) {
  if (!c.env.TURNSTILE_SECRET) return true;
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

// ---------------------------------------------------------------- coupons
async function couponCheck(D, code, sub) {
  const code2 = String(code || '').trim().toUpperCase();
  if (!code2) return { disc: 0 };
  const cp = await D.prepare('select * from coupons where code=? and active=1').bind(code2).first();
  if (!cp) return { err: 'This coupon code is not valid' };
  if (cp.expires && cp.expires < new Date().toISOString().slice(0, 10)) return { err: 'This coupon has expired' };
  if (cp.maxuse && cp.used >= cp.maxuse) return { err: 'This coupon has been fully used' };
  if (sub < cp.min) return { err: `Add items worth ₹${cp.min} or more to use this coupon` };
  return { cp, disc: Math.min(sub, Math.floor(sub * cp.pct / 100)) };
}

// ---------------------------------------------------------------- orders / payment
async function markPaid(c, col, val, payRef) {
  const o = await c.D.prepare(`select * from orders where ${col}=?`).bind(val).first();
  if (!o || !['pending', 'expired'].includes(o.status)) return;
  const r = await c.D.prepare("update orders set status='paid',pay_ref=coalesce(?,pay_ref) where id=? and status in ('pending','expired')").bind(payRef || null, o.id).run();
  if (!r.meta.changes) return; // another request already handled it
  if (o.status === 'expired') for (const i of JSON.parse(o.items)) await c.D.prepare('update products set stock=max(stock-?,0) where id=?').bind(i.q, i.id).run();
  await notifyOrder(c, { ...o, status: 'paid' });
}
async function notifyOrder(c, o) {
  c.wait(Promise.all([
    mail(c.env, { to: o.email, subject: `Order confirmed: ${orderNo(o.id)} | Itraveda`, html: customerOrderMail(o, c.origin) }),
    mail(c.env, { to: c.env.ADMIN_EMAIL, subject: `New order ${orderNo(o.id)} · ₹${o.total}`, html: adminOrderMail(o, c.origin), replyTo: o.email || undefined })
  ]));
}
async function restock(D, items) { for (const i of items) await D.prepare('update products set stock=stock+? where id=?').bind(i.q, i.id).run(); }

async function expire(c) {
  if (Math.random() < 0.05) { const t = Date.now(); await c.D.prepare('delete from rl where exp<?').bind(t).run(); await c.D.prepare('delete from otps where exp<?').bind(t).run(); } // housekeeping
  const { results } = await c.D.prepare("select id,ref,method,pay_id,items,coupon,discount from orders where status='pending' and method!='cod' and created<datetime('now','-30 minutes') limit 20").all();
  for (const x of results) {
    try {
      let paid = false;
      if (x.method === 'cashfree' && c.env.CF_ID) paid = (await (await fetch(`${cfBase(c.env)}/orders/${x.ref}`, { headers: cfHeaders(c.env) })).json()).order_status === 'PAID';
      else if (x.method === 'razorpay' && c.env.RZP_KEY && x.pay_id) paid = (await (await fetch('https://api.razorpay.com/v1/orders/' + x.pay_id, { headers: { authorization: rzpAuth(c.env) } })).json()).status === 'paid';
      if (paid) { await markPaid(c, 'ref', x.ref); continue; }
    } catch { continue; } // gateway unreachable: leave it pending, try next time
    const r = await c.D.prepare("update orders set status='expired' where id=? and status='pending'").bind(x.id).run();
    if (r.meta.changes) { await restock(c.D, JSON.parse(x.items)); if (x.coupon && x.discount) await c.D.prepare('update coupons set used=max(used-1,0) where code=?').bind(x.coupon).run(); }
  }
}

async function createOrder(c) {
  const { env, D } = c, b = await c.body();
  await expire(c);
  if (!await human(c, b)) return SEC_FAIL();
  if (!await limit(c, 'order:' + c.ip, 15, 3600)) return TOO_MANY();
  const name = clean(b.name, 80), phone = cleanPhone(b.phone), addr = clean(b.addr, 400), state = clean(b.state, 40);
  if (name.length < 2) return J({ error: 'Please enter your name' }, 400);
  if (!phoneOk(phone)) return J({ error: 'Enter a valid 10-digit mobile number' }, 400);
  let email = lowerEmail(b.email);
  if (email && !emailOk(email)) return J({ error: 'Enter a valid email address' }, 400);
  // Signed-in customer who left the email box empty: send the confirmation to their account email.
  if (!email && c.me) email = lowerEmail((await D.prepare('select email from users where id=?').bind(c.me.id).first())?.email);
  if (addr.length < 10 || !/\b\d{6}\b/.test(addr)) return J({ error: 'Enter your full address including the 6-digit pin code' }, 400);
  if (!state) return J({ error: 'Please select your state' }, 400);
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 20) return J({ error: 'Your cart is empty' }, 400);
  const method = ['cod', 'razorpay', 'cashfree'].includes(b.method) ? b.method : 'cod';
  if (method === 'razorpay' && !(env.RZP_KEY && env.RZP_SECRET) || method === 'cashfree' && !(env.CF_ID && env.CF_SECRET)) return J({ error: 'This payment method is not available right now' }, 400);

  const want = new Map();
  for (const i of b.items) { const id = +i.id, q = Math.max(1, Math.min(10, +i.q | 0)); if (id) want.set(id, Math.min(10, (want.get(id) || 0) + q)); }
  const ids = [...want.keys()];
  const { results: ps } = await D.prepare(`select * from products where active=1 and price>0 and id in (${ids.map(() => '?').join()})`).bind(...ids).all();
  if (ps.length !== ids.length) return J({ error: 'An item in your cart is no longer available. Please review your cart.' }, 400);
  let sub = 0; const items = [];
  for (const p of ps) { const q = want.get(p.id); if (p.stock < q) return J({ error: `Only ${Math.max(p.stock, 0)} left of ${p.name}${p.size ? ' ' + p.size : ''}` }, 400); sub += p.price * q; items.push({ id: p.id, n: p.name + (p.size ? ' ' + p.size : ''), q, p: p.price }); }
  const { cp, disc = 0, err } = await couponCheck(D, b.coupon, sub);
  if (err) return J({ error: err }, 400);
  // Free shipping is judged before the online-payment discount, so paying online never takes the order below the free-shipping line.
  const ship = sub - disc >= SITE.freeShipOver ? 0 : SITE.shipFee, off = prepaidOff(sub - disc, method), total = sub - disc - off + ship, ref = crypto.randomUUID(), utm = cleanUtm(b.utm);

  // claim the coupon atomically so its max-use limit can never be exceeded; released again if the order fails
  if (disc) {
    const r = await D.prepare('update coupons set used=used+1 where code=? and (maxuse=0 or used<maxuse)').bind(cp.code).run();
    if (!r.meta.changes) return J({ error: 'This coupon has been fully used' }, 400);
  }
  const unuse = () => disc ? D.prepare('update coupons set used=max(used-1,0) where code=?').bind(cp.code).run() : null;
  // reserve stock atomically (never goes below zero), undo on any failure
  const taken = [];
  for (const i of items) {
    const r = await D.prepare('update products set stock=stock-? where id=? and stock>=?').bind(i.q, i.id, i.q).run();
    if (!r.meta.changes) { await restock(D, taken); await unuse(); return J({ error: `${i.n} just sold out. Please review your cart.` }, 400); }
    taken.push(i);
  }
  let id;
  try {
    const r = await D.prepare('insert into orders(ref,user_id,name,phone,email,addr,items,ship,total,method,status,discount,coupon,state,prepaid_off,utm) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(ref, c.me?.id || null, name, phone, email, addr, JSON.stringify(items), ship, total, method, method === 'cod' ? 'placed' : 'pending', disc, disc ? cp.code : '', state, off, utm).run();
    id = r.meta.last_row_id;
  } catch (e) { await restock(D, taken); await unuse(); throw e; }
  const fail = async msg => { await D.prepare("update orders set status='cancelled' where id=?").bind(id).run(); await restock(D, items); await unuse(); return J({ error: msg }, 502); };

  if (method === 'cod') { await notifyOrder(c, { id, ref, name, phone, email, addr, state, items: JSON.stringify(items), ship, total, method, discount: disc, coupon: disc ? cp.code : '' }); return J({ ref }); }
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
  'GET products': async c => J((await c.D.prepare('select id,slug,name,name_hi,tagline,category,scent,price,stock,img,grp,size from products where active=1 and price>0').all()).results, 200, { 'cache-control': 'public,max-age=60' }),

  'GET config': async c => J({ ts: c.env.TURNSTILE_SITEKEY || '' }, 200, { 'cache-control': 'public,max-age=300' }),

  'GET me': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    const u = await c.D.prepare('select id,email,name,role,gender,dob from users where id=?').bind(c.me.id).first();
    return u ? J(u) : J({ error: 'auth' }, 401);
  },
  'GET my-orders': async c => {
    if (!c.me) return J({ error: 'auth' }, 401);
    return J((await c.D.prepare('select id,ref,total,status,created,items,track from orders where user_id=? order by id desc limit 100').bind(c.me.id).all()).results.map(o => ({ ...o, no: orderNo(o.id) })));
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
    let verified = false;
    if (mailOn(c.env)) {
      if (!await otpCheck(c, email, 'signup', b.code)) return J({ error: 'The code is wrong or expired. Request a new one.' }, 400);
      verified = true;
    }
    if (await c.D.prepare('select 1 from users where lower(email)=?').bind(email).first()) return J({ error: 'This email is already registered. Please sign in.' }, 400);
    // Only an email-verified sign-up can become admin.
    const role = verified && c.env.ADMIN_EMAIL && email === lowerEmail(c.env.ADMIN_EMAIL) ? 'admin' : 'user';
    const pwh = await hashPw(b.password); let r;
    try { r = await c.D.prepare("insert into users(email,name,pw,role,gender,dob,created) values(?,?,?,?,?,?,datetime('now'))").bind(email, name, pwh, role, gender, dob).run(); }
    catch { r = await c.D.prepare('insert into users(email,name,pw,role,gender,dob) values(?,?,?,?,?,?)').bind(email, name, pwh, role, gender, dob).run(); }
    c.wait(mail(c.env, { to: email, subject: 'Welcome to Itraveda', html: welcomeMail(name, c.origin) }));
    return J({ token: await sign({ id: r.meta.last_row_id, role }, c.S), user: { email, name, role } });
  },
  'POST login': async c => {
    const b = await c.body(), email = lowerEmail(b.email);
    if (!await human(c, b)) return SEC_FAIL();
    if (!await limit(c, `login:${c.ip}:${email}`, 8, 900)) return TOO_MANY();
    const u = await c.D.prepare('select * from users where lower(email)=?').bind(email).first();
    if (!u || !await checkPw(String(b.password || ''), u.pw)) return J({ error: 'Wrong email or password' }, 401);
    return J({ token: await sign({ id: u.id, role: u.role }, c.S), user: { email: u.email, name: u.name, role: u.role } });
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
    const b = await c.body(), { disc, err } = await couponCheck(c.D, b.code, Math.max(0, +b.subtotal || 0));
    return err ? J({ error: err }, 400) : J({ ok: 1, discount: disc });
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
const ADMIN = {
  'POST upload': async c => {
    if (!c.env.R2) return J({ error: 'Photo storage (R2) is not connected. See the README.' }, 400);
    const type = (c.rq.headers.get('content-type') || '').split(';')[0], ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type];
    if (!ext) return J({ error: 'Only JPG, PNG, WebP or GIF images are allowed' }, 400);
    const buf = await c.rq.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 5 * 1024 * 1024) return J({ error: 'Image must be under 5 MB' }, 400);
    const k = crypto.randomUUID() + '.' + ext;
    await c.env.R2.put(k, buf, { httpMetadata: { contentType: type } });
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
      products: (await q('select count(*) n from products where active=1')).n,
      subscribers: (await q('select count(*) n from subscribers')).n,
      days: (await c.D.prepare("select date(created) d,sum(total) t,count(*) c from orders where created>=date('now','-6 day') and status in " + OK_STATUS + ' group by d order by d').all()).results
    });
  },
  'GET orders': async c => J((await c.D.prepare('select * from orders order by id desc limit 200').all()).results),
  'GET products': async c => J((await c.D.prepare('select * from products order by id desc').all()).results),
  'GET report': async c => {
    const t = {};
    for (const o of (await c.D.prepare(`select items from orders where status in ${OK_STATUS}`).all()).results) for (const i of JSON.parse(o.items)) { t[i.n] ||= { n: i.n, q: 0, t: 0 }; t[i.n].q += i.q; t[i.n].t += i.q * i.p; }
    return J(Object.values(t).sort((a, b) => b.t - a.t));
  },
  'GET coupons': async c => J((await c.D.prepare('select * from coupons').all()).results),
  'GET reviews': async c => J((await c.D.prepare('select r.*,p.name pn from reviews r join products p on p.id=r.product_id where approved=0 order by r.id desc').all()).results),
  'GET customers': async c => J((await c.D.prepare(`select u.id,u.name,u.email,u.gender,u.dob,u.role,(select count(*) from orders o where o.user_id=u.id and o.status in ${OK_STATUS}) orders,(select coalesce(sum(total),0) from orders o where o.user_id=u.id and o.status in ${OK_STATUS}) spent from users u order by u.id desc limit 1000`).all()).results),
  'GET messages': async c => J((await c.D.prepare('select * from messages order by id desc limit 50').all()).results),
  'GET subscribers': async c => J((await c.D.prepare('select email,created from subscribers order by created desc').all()).results),

  'POST coupon': async c => {
    const b = await c.body(), code = clean(b.code, 30).toUpperCase().replace(/\s/g, ''), pct = +b.pct;
    if (!code || !(pct >= 1 && pct <= 90)) return J({ error: 'Enter a code and a discount between 1 and 90%' }, 400);
    await c.D.prepare('insert into coupons(code,pct,min,active,expires,maxuse) values(?,?,?,?,?,?) on conflict(code) do update set pct=excluded.pct,min=excluded.min,active=excluded.active,expires=excluded.expires,maxuse=excluded.maxuse')
      .bind(code, pct, Math.max(0, +b.min || 0), b.active == 0 ? 0 : 1, /^\d{4}-\d\d-\d\d$/.test(b.expires || '') ? b.expires : '', Math.max(0, +b.maxuse || 0)).run();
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
    if (st === 'cancelled' && old.status !== 'cancelled') { await restock(c.D, JSON.parse(old.items)); if (old.coupon && old.discount) await c.D.prepare('update coupons set used=max(used-1,0) where code=?').bind(old.coupon).run(); }
    await c.D.prepare('update orders set status=?,track=? where id=?').bind(st, b.track != null ? clean(b.track, 60) : old.track, id).run();
    if (st === 'shipped' && old.status !== 'shipped') {
      const o = { ...old, status: st, track: b.track != null ? clean(b.track, 60) : old.track };
      c.wait(mail(c.env, { to: o.email, subject: `Your Itraveda order ${orderNo(o.id)} has shipped`, html: shippedMail(o, c.origin) }));
    }
    return J({ ok: 1 });
  },
  'POST product': async c => {
    const b = await c.body(), slug = clean(b.slug, 80).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''), price = Math.round(+b.price), stock = Math.round(+b.stock);
    if (!slug || !clean(b.name, 80) || !(price >= 0) || !(stock >= 0)) return J({ error: 'Name, slug, price and stock are required (numbers cannot be negative)' }, 400);
    const active = b.active == 0 ? 0 : 1;
    if (active && price <= 0) return J({ error: 'Set a price above 0 before turning a product on' }, 400);
    const a = [slug, clean(b.name, 80), clean(b.tagline, 160), clean(b.category, 60), price, stock, clean(b.img, 300), clean(b.desc, 2000), active, clean(b.grp, 60), clean(b.size, 30), clean(b.name_hi, 80), clean(b.notes, 200), clean(b.intent, 160), clean(b.scent, 20)];
    try {
      if (b.id) await c.D.prepare('update products set slug=?,name=?,tagline=?,category=?,price=?,stock=?,img=?,desc=?,active=?,grp=?,size=?,name_hi=?,notes=?,intent=?,scent=? where id=?').bind(...a, +b.id).run();
      else await c.D.prepare('insert into products(slug,name,tagline,category,price,stock,img,desc,active,grp,size,name_hi,notes,intent,scent) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...a).run();
    } catch (e) { return J({ error: /UNIQUE/i.test(String(e)) ? 'That slug is already used by another product' : 'Could not save the product' }, 400); }
    return J({ ok: 1 });
  }
};
