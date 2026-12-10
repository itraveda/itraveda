// Admin routes added in v11: users + wallet, referral codes, settings, expense sheet, coupon controls, product tools, shipping.
// Every handler here runs only for a signed-in admin (the role is re-checked in the database before it is called).
import { J, clean, sqlNow, mail } from './util.js';
import { orderNo } from './site.js';
import { shippedMail } from './mails.js';
import { DEFAULTS, getSettings, setting, safeUrl } from './settings.js';
import * as W from './wallet.js';
import { expenseReport, EXP_CATS } from './expenses.js';
import { invoiceAttachment } from './invoice.js';
import { customerOrderMail } from './mails.js';
import { CARRIERS, trackLink, httpUrl, srOn, sr, srShip, srTrack } from './ship.js';

const OK = "('paid','placed','shipped','delivered')";
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
const NUMERIC = ['free_ship_over', 'ship_fee', 'prepaid_pct', 'prepaid_max', 'prepaid_flat', 'signup_bonus', 'bonus_months', 'ref_bonus', 'ref_months', 'ref_cap', 'wallet_pct', 'max_off', 'bonus_ip_limit', 'pkg_kg', 'pkg_l', 'pkg_b', 'pkg_h', 'hero_max'];
const SWITCH = ['wallet_on', 'ref_on', 'test_on'];

export const ROUTES2 = {};

export const ADMIN2 = {
  // ---------------------------------------------------------------- customers + Itraveda Wallet
  'GET users': async c => J((await c.D.prepare(`select u.id,u.name,u.email,u.role,u.ref_code,u.referred_by,u.wallet_off,u.created,
    (select coalesce(sum(l.left),0) from wallet_lots l where l.user_id=u.id and l.left>0 and (l.exp='' or l.exp>?)) as bal,
    (select count(*) from orders o where o.user_id=u.id and o.status in ${OK}) as orders from users u order by u.id desc limit 1000`).bind(sqlNow()).all()).results),
  'GET wallet': async c => {
    const id = +c.url.searchParams.get('id'), u = await c.D.prepare('select id,name,email,ref_code,referred_by,wallet_off from users where id=?').bind(id).first();
    if (!u) return J({ error: 'Customer not found' }, 404);
    const [lots, tx, refs] = await Promise.all([
      c.D.prepare('select * from wallet_lots where user_id=? order by id desc limit 100').bind(id).all(), c.D.prepare('select * from wallet_tx where user_id=? order by id desc limit 80').bind(id).all(),
      c.D.prepare('select id,name,email,created from users where referred_by=? order by id desc limit 100').bind(id).all()]);
    const by = u.referred_by ? await c.D.prepare('select name,email from users where id=?').bind(u.referred_by).first() : null;
    return J({ user: u, balance: await W.balance(c.D, id), lots: lots.results, tx: tx.results, referrals: refs.results, referredBy: by, now: sqlNow() });
  },
  'POST wallet-adjust': async c => {
    const b = await c.body(), id = +b.id, amt = Math.round(+b.amount), note = clean(b.note, 120) || 'Admin adjustment', months = Math.max(0, Math.min(60, Math.round(+b.months) || 0));
    if (!id || !amt || Math.abs(amt) > 100000) return J({ error: 'Enter an amount (use a minus sign to take money out)' }, 400);
    if (!await c.D.prepare('select 1 from users where id=?').bind(id).first()) return J({ error: 'Customer not found' }, 404);
    if (amt > 0) { await W.credit(c.D, id, amt, { kind: 'admin', note, months, admin: c.me.id }); return J({ ok: 1 }); }
    const t = await W.debit(c.D, id, -amt, { kind: 'admin', note, admin: c.me.id });
    return t ? J({ ok: 1 }) : J({ error: 'The customer does not have that much wallet balance' }, 400);
  },
  'POST wallet-lot': async c => {
    const b = await c.body(), lot = await c.D.prepare('select * from wallet_lots where id=?').bind(+b.lot_id).first();
    if (!lot) return J({ error: 'Credit not found' }, 404);
    if (b.action === 'expire') {
      if (lot.left > 0) { await c.D.prepare('update wallet_lots set left=0 where id=?').bind(lot.id).run(); await c.D.prepare('insert into wallet_tx(user_id,delta,kind,note,admin_id) values(?,?,?,?,?)').bind(lot.user_id, -lot.left, 'admin', 'Credit removed by admin', c.me.id).run(); }
      return J({ ok: 1 });
    }
    const exp = String(b.exp || '').trim();
    if (exp && !isDay(exp)) return J({ error: 'Use the date format YYYY-MM-DD (leave blank for no expiry)' }, 400);
    await c.D.prepare('update wallet_lots set exp=? where id=?').bind(exp ? exp + ' 23:59:59' : '', lot.id).run();
    return J({ ok: 1 });
  },
  'POST wallet-freeze': async c => { const b = await c.body(); await c.D.prepare('update users set wallet_off=? where id=?').bind(b.off ? 1 : 0, +b.id).run(); return J({ ok: 1 }); },
  'POST ref-code': async c => {
    const b = await c.body(), id = +b.id, u = await c.D.prepare('select id,name from users where id=?').bind(id).first();
    if (!u) return J({ error: 'Customer not found' }, 404);
    const code = clean(b.code, 12).toUpperCase().replace(/\s/g, '');
    if (code) {
      if (!/^[A-Z0-9]{4,12}$/.test(code)) return J({ error: 'Code must be 4–12 letters or numbers' }, 400);
      try { await c.D.prepare('update users set ref_code=? where id=?').bind(code, id).run(); } catch { return J({ error: 'That code is already used by someone else' }, 400); }
      return J({ ok: 1, code });
    }
    await c.D.prepare("update users set ref_code='' where id=?").bind(id).run();
    return J({ ok: 1, code: await W.ensureRefCode(c.D, { id, name: u.name, ref_code: '' }) });
  },

  // ---------------------------------------------------------------- settings (wallet rules, social links, shipping defaults)
  'GET settings': async c => {
    const S = await getSettings(c.env, true), out = {}; for (const k of Object.keys(DEFAULTS)) out[k] = S[k];
    if (S.test_code) await c.D.prepare('insert or ignore into coupons(code,pct,flat,min,active,private,peruser,maxuse) values(?,0,0,0,1,1,0,0)').bind(String(S.test_code).toUpperCase()).run().catch(() => {}); // so the secret test coupon is listed in Admin -> Coupons
    return J({ s: out, sr: srOn(c.env), srWebhook: !!c.env.SR_WEBHOOK_TOKEN, origin: c.origin });
  },
  'POST settings': async c => {
    const b = await c.body();
    for (const k of Object.keys(DEFAULTS)) {
      if (!(k in b)) continue; let v = b[k];
      if (SWITCH.includes(k)) v = v ? '1' : '0';
      else if (NUMERIC.includes(k)) { v = Number(v); if (!(v >= 0) || v > 100000) return J({ error: `${k.replace(/_/g, ' ')} must be a number` }, 400); if (k === 'hero_max') v = Math.max(1, Math.min(6, Math.round(v))); if (k === 'wallet_pct' && v > 100) return J({ error: 'Wallet percentage cannot be above 100' }, 400); if (k === 'prepaid_pct' && v > 50) return J({ error: 'Online payment discount cannot be above 50%' }, 400); v = String(v); }
      else if (k.startsWith('social_')) { v = safeUrl(v); if (b[k] && !v) return J({ error: 'Social links must start with https://' }, 400); }
      else if (k === 'test_code') {
        v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
        if (v.length < 6) return J({ error: 'The test coupon code needs at least 6 letters or numbers' }, 400);
        const old = String((await getSettings(c.env, true)).test_code || '').toUpperCase();
        if (old && old !== v) { // changing the secret code retires the old one completely
          await c.D.prepare('delete from coupon_uses where code=?').bind(old).run(); await c.D.prepare('delete from coupon_grants where code=?').bind(old).run(); await c.D.prepare('delete from coupons where code=?').bind(old).run();
        }
        if (await c.D.prepare('select 1 from coupons where code=? and (pct>0 or flat>0)').bind(v).first()) return J({ error: 'That code is already a normal coupon. Choose a different secret code.' }, 400);
      }
      else if (k === 'ref_when') v = v === 'first_order' ? 'first_order' : 'signup';
      else if (k === 'carriers') v = String(v).split(',').map(x => x.trim()).filter(x => CARRIERS[x]).join(',') || 'other';
      else v = clean(v, 80);
      await setting(c.env, k, v);
    }
    return J({ ok: 1 });
  },

  // ---------------------------------------------------------------- home hero showcase (Admin -> Home hero)
  // Body: { items: [{ key, img, why }, ...] } in slider order. Every listed product group becomes a hero (position = list order, 1 first),
  // every other product is taken out of the hero, and `img` (optional) is the showcase photo used in the slider instead of the product's main photo.
  'POST hero': async c => {
    const b = await c.body(), items = Array.isArray(b.items) ? b.items.slice(0, 12) : [], keys = [], st = [], picks = [];
    for (const it of items) {
      const key = clean(it?.key, 60); if (!key || keys.includes(key)) continue; keys.push(key);
      const why = clean(it.why, 90), img = String(it.img || '').trim();
      st.push(c.D.prepare('insert into product_look(key,color,why,hero,hero_pos) values(?,?,?,1,?) on conflict(key) do update set why=excluded.why,hero=1,hero_pos=excluded.hero_pos').bind(key, '', why, keys.length));
      picks.push([key, /^(\/products\/[\w.-]+\.(webp|jpg)|\/img\/p-[a-f0-9-]{36}(-sm|-th)?\.(webp|jpg)|https:\/\/[^\s"'<>]{4,280})$/.test(img) ? img : '']);
    }
    st.push(keys.length
      ? c.D.prepare(`update product_look set hero=0,hero_pos=0 where hero=1 and key not in (${keys.map(() => '?').join(',')})`).bind(...keys)
      : c.D.prepare('update product_look set hero=0,hero_pos=0 where hero=1'));
    st.push(c.D.prepare("delete from product_look where color='' and why='' and hero=0 and hero_pos=0"));
    try { await c.D.batch(st); } catch { return J({ error: 'Could not save the hero list. Run itraveda_all.sql once (README, step 4), then try again.' }, 500); }
    let photos = true;
    try {
      const q = picks.map(([k, u]) => u ? c.D.prepare('insert into hero_pick(key,img) values(?,?) on conflict(key) do update set img=excluded.img').bind(k, u) : c.D.prepare('delete from hero_pick where key=?').bind(k));
      q.push(keys.length ? c.D.prepare(`delete from hero_pick where key not in (${keys.map(() => '?').join(',')})`).bind(...keys) : c.D.prepare('delete from hero_pick'));
      await c.D.batch(q);
    } catch { photos = false; }
    return J({ ok: 1, photos });
  },

  // ---------------------------------------------------------------- expense sheet
  'GET expenses': async c => {
    const r = await expenseReport(c.D), S = await getSettings(c.env, true);
    return J({ ...r, cats: EXP_CATS, token: S.exp_token || '', origin: c.origin });
  },
  'POST expense': async c => {
    const b = await c.body(), amt = Math.round(+b.amount), day = isDay(b.day) ? b.day : sqlNow().slice(0, 10), cat = clean(b.category, 40);
    if (!cat || !(amt > 0) || amt > 1e8) return J({ error: 'Choose a type and enter an amount above 0' }, 400);
    const a = [day, cat, amt, clean(b.note, 200), Math.max(0, +b.product_id || 0)];
    if (b.id) await c.D.prepare('update expenses set day=?,category=?,amount=?,note=?,product_id=? where id=?').bind(...a, +b.id).run();
    else await c.D.prepare('insert into expenses(day,category,amount,note,product_id) values(?,?,?,?,?)').bind(...a).run();
    return J({ ok: 1 });
  },
  'POST expense-delete': async c => { const b = await c.body(); await c.D.prepare('delete from expenses where id=?').bind(+b.id).run(); return J({ ok: 1 }); },
  // Partner link: anyone with it can read (not change) the sheet. "off" kills the old link; "create" makes a new one.
  'POST expense-share': async c => {
    const b = await c.body(), t = b.action === 'off' ? '' : hex(16);
    await setting(c.env, 'exp_token', t); return J({ ok: 1, token: t });
  },

  // ---------------------------------------------------------------- coupons: secret-coupon accounts, delete
  'GET coupon-grants': async c => J((await c.D.prepare('select u.id,u.name,u.email,g.created from coupon_grants g join users u on u.id=g.user_id where g.code=? order by g.created desc').bind(String(c.url.searchParams.get('code') || '').toUpperCase()).all()).results),
  'POST coupon-grant': async c => {
    const b = await c.body(), code = String(b.code || '').toUpperCase(), email = String(b.email || '').trim().toLowerCase();
    const tc = String((await getSettings(c.env)).test_code || '').toUpperCase();
    if (tc && code === tc) await c.D.prepare('insert or ignore into coupons(code,pct,flat,min,active,private,peruser,maxuse) values(?,0,0,0,1,1,0,0)').bind(code).run(); // the secret test coupon is created here if it does not exist yet
    if (!await c.D.prepare('select 1 from coupons where code=?').bind(code).first()) return J({ error: 'Coupon not found' }, 404);
    const u = await c.D.prepare('select id from users where lower(email)=?').bind(email).first();
    if (!u) return J({ error: 'No account with that email. The customer must sign up first.' }, 404);
    if (b.remove) await c.D.prepare('delete from coupon_grants where code=? and user_id=?').bind(code, u.id).run();
    else await c.D.prepare('insert or ignore into coupon_grants(code,user_id) values(?,?)').bind(code, u.id).run();
    return J({ ok: 1 });
  },
  'POST coupon-delete': async c => { const b = await c.body(), code = String(b.code || '').toUpperCase(); await c.D.prepare('delete from coupon_grants where code=?').bind(code).run(); await c.D.prepare('delete from coupons where code=?').bind(code).run(); return J({ ok: 1 }); },

  // ---------------------------------------------------------------- products: delete, move up/down, photo clean-up
  'POST product-delete': async c => {
    const b = await c.body(), id = +b.id, p = await c.D.prepare('select slug,img,images from products where id=?').bind(id).first();
    if (!p) return J({ error: 'Product not found' }, 404);
    await c.D.prepare('delete from reviews where product_id=?').bind(id).run(); await c.D.prepare('delete from products where id=?').bind(id).run();
    return J({ ok: 1 }); // past orders keep their own copy of the item name and price
  },
  'POST product-move': async c => {
    const b = await c.body(), rows = (await c.D.prepare('select id,grp from products order by pos,id').all()).results, groups = [], at = new Map();
    for (const r of rows) { const k = r.grp || 'id' + r.id; if (!at.has(k)) { at.set(k, groups.length); groups.push([]); } groups[at.get(k)].push(r.id); }
    const mine = groups.findIndex(g => g.includes(+b.id)); if (mine < 0) return J({ error: 'Product not found' }, 404);
    const to = mine + (b.dir === 'up' ? -1 : 1); if (to < 0 || to >= groups.length) return J({ ok: 1 });
    [groups[mine], groups[to]] = [groups[to], groups[mine]];
    const ups = []; let pos = 10; for (const g of groups) { for (const id of g) ups.push(c.D.prepare('update products set pos=? where id=?').bind(pos, id)); pos += 10; }
    for (let i = 0; i < ups.length; i += 50) await c.D.batch(ups.slice(i, i + 50));
    return J({ ok: 1 });
  },
  // delete an uploaded photo from storage once no product uses it any more
  'POST img-delete': async c => {
    const b = await c.body(), m = /^\/img\/((?:p-)?[a-f0-9-]{36})\.(jpg|png|webp|gif)$/.exec(String(b.url || ''));
    if (!m) return J({ ok: 1 });
    const used = await c.D.prepare('select 1 from products where img=? or images like ?').bind(b.url, '%' + b.url + '%').first();
    if (!used) {
      const keys = [m[1] + '.' + m[2]]; if (m[1].startsWith('p-')) keys.push(`${m[1]}-sm.${m[2]}`, `${m[1]}-th.${m[2]}`);
      if (c.env.R2) await c.env.R2.delete(keys);
      await c.D.prepare(`delete from img_store where k in (${keys.map(() => '?').join()})`).bind(...keys).run().catch(() => {});
      await c.D.prepare('delete from photo_types where url=?').bind(b.url).run().catch(() => {});
    }
    return J({ ok: 1 });
  },

  // ---------------------------------------------------------------- shipping and tracking
  'POST order-ship': async c => {
    const b = await c.body(), id = +b.id, o = await c.D.prepare('select * from orders where id=?').bind(id).first();
    if (!o) return J({ error: 'Order not found' }, 404);
    const ck = String(b.carrier || ''), custom = clean(b.carrier_name, 40);
    const carrier = CARRIERS[ck] ? (ck === 'other' && custom ? 'other:' + custom : ck) : '';
    const track = clean(b.track, 60), url = httpUrl(b.track_url);
    if (b.track_url && !url) return J({ error: 'The tracking link must start with https://' }, 400);
    await c.D.prepare('update orders set carrier=?,track=?,track_url=?,ship_status=? where id=?').bind(carrier, track, url, clean(b.ship_status, 80), id).run();
    if (b.mark && ['placed', 'paid'].includes(o.status)) {
      await c.D.prepare("update orders set status='shipped' where id=?").bind(id).run();
      const n = { ...o, status: 'shipped', track, carrier, track_url: url }; c.wait(mail(c.env, { to: o.email, subject: `Your Itraveda order ${orderNo(o.id)} has shipped`, html: shippedMail(n, c.origin) }));
    }
    return J({ ok: 1 });
  },
  // Shiprocket: create the order (all details come from the checkout form), assign a courier + AWB, request pickup, print label
  'POST order-sr': async c => {
    const b = await c.body(), o = await c.D.prepare('select * from orders where id=?').bind(+b.id).first();
    if (!o) return J({ error: 'Order not found' }, 404);
    try {
      if (b.action === 'create') {
        if (!['placed', 'paid', 'shipped'].includes(o.status)) return J({ error: 'Only confirmed orders can be sent to Shiprocket' }, 400);
        if (o.track && String(o.carrier).startsWith('shiprocket')) return J({ error: 'This order already has a Shiprocket AWB: ' + o.track }, 400);
        const r = await srShip(c.env, o), carrier = 'shiprocket' + (r.courier ? ':' + r.courier : '');
        await c.D.prepare("update orders set sr_order_id=?,sr_shipment_id=?,track=?,carrier=?,track_url='',ship_status='AWB assigned' where id=?").bind(r.srOrder, r.shipmentId, r.awb, carrier, o.id).run();
        return J({ ok: 1, awb: r.awb, courier: r.courier, carrier });
      }
      if (!o.sr_shipment_id) return J({ error: 'Send this order to Shiprocket first' }, 400);
      if (b.action === 'pickup') { const r = await sr(c.env, 'POST', '/courier/generate/pickup', { shipment_id: [o.sr_shipment_id] }); return r.ok ? J({ ok: 1, message: r.json?.response?.data || r.json?.message || 'Pickup requested' }) : J({ error: String(r.json?.message || 'Pickup could not be requested').slice(0, 250) }, 400); }
      if (b.action === 'label') {
        const r = await sr(c.env, 'POST', '/courier/generate/label', { shipment_id: [o.sr_shipment_id] }), u = r.json?.label_url;
        if (!u) return J({ error: String(r.json?.message || 'The label is not ready yet. Try again after assigning a courier.').slice(0, 250) }, 400);
        await c.D.prepare('update orders set label_url=? where id=?').bind(u, o.id).run(); return J({ ok: 1, url: u });
      }
    } catch (e) { return J({ error: String(e.message || e).slice(0, 300) }, 400); }
    return J({ error: 'Unknown action' }, 400);
  },
  // Email the invoice (again) to the customer, or to any address typed in.
  'POST order-invoice-mail': async c => {
    const b = await c.body(), o = await c.D.prepare('select * from orders where id=?').bind(+b.id).first();
    if (!o) return J({ error: 'Order not found' }, 404);
    const to = String(b.to || o.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return J({ error: 'This order has no email address. Type one in.' }, 400);
    const inv = await invoiceAttachment(c.env, o, c.origin);
    const ok = await mail(c.env, { to, subject: `Your invoice ${inv.no} | Itraveda`, html: customerOrderMail(o, c.origin, inv), attachments: [inv.file] });
    return ok ? J({ ok: 1, to }) : J({ error: 'Email is not set up or could not be sent. Check RESEND_KEY and MAIL_FROM.' }, 400);
  },
  'GET order-track': async c => {
    const o = await c.D.prepare('select track,carrier,track_url,ship_status from orders where id=?').bind(+c.url.searchParams.get('id')).first();
    if (!o?.track) return J({ error: 'No tracking number yet' }, 404);
    let live = null; if (String(o.carrier).startsWith('shiprocket') && srOn(c.env)) { try { live = await srTrack(c.env, o.track); } catch { /* ignore */ } }
    if (live?.status && live.status !== o.ship_status) await c.D.prepare('update orders set ship_status=? where track=?').bind(live.status, o.track).run();
    return J({ link: trackLink(o), live });
  },
  'GET sr-pickups': async c => {
    try { const r = await sr(c.env, 'GET', '/settings/company/pickup'); return J({ names: (r.json?.data?.shipping_address || []).map(a => a.pickup_location).filter(Boolean) }); }
    catch (e) { return J({ error: String(e.message || e).slice(0, 250) }, 400); }
  }
};
