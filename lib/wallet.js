// Itraveda Wallet. Every credit is a "lot" with its own expiry; spending takes from the lot that expires first.
// Debits use one conditional UPDATE per lot (left>=?), so two orders at once can never spend the same rupees.
import { sqlNow } from './util.js';
import { n } from './settings.js';

const addMonths = months => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() + months); return sqlNow(d); };
export const expAt = months => months > 0 ? addMonths(months) : '';

const VALID = "left>0 and (exp='' or exp>?)";
export async function lots(D, uid) {
  return (await D.prepare(`select id,amount,left,kind,note,exp,created from wallet_lots where user_id=? and ${VALID} order by (exp=''),exp,id`).bind(uid, sqlNow()).all()).results;
}
export async function balance(D, uid) {
  const r = await D.prepare(`select coalesce(sum(left),0) as b from wallet_lots where user_id=? and ${VALID}`).bind(uid, sqlNow()).first();
  return r?.b || 0;
}
export async function credit(D, uid, amt, { kind = 'credit', note = '', months = 0, exp, admin = 0, orderId = 0 } = {}) {
  amt = Math.round(amt); if (!(amt > 0)) return 0;
  const e = exp !== undefined ? exp : expAt(months);
  const r = await D.prepare('insert into wallet_lots(user_id,amount,left,kind,note,exp) values(?,?,?,?,?,?)').bind(uid, amt, amt, kind, note, e).run();
  await D.prepare('insert into wallet_tx(user_id,delta,kind,note,order_id,admin_id) values(?,?,?,?,?,?)').bind(uid, amt, kind, note, orderId, admin).run();
  return r.meta.last_row_id;
}
// A reward that can only ever be paid once per (user, reason), e.g. 'signup' or 'ref:123'.
export async function creditOnce(D, uid, reason, amt, opts) {
  const r = await D.prepare('insert or ignore into wallet_once(user_id,reason) values(?,?)').bind(uid, reason).run();
  if (!r.meta.changes) return 0;
  return credit(D, uid, amt, opts);
}
// Spend `amt` rupees. Returns [[lotId, rupees], ...] (store it on the order to refund exactly) or null when the balance is not enough.
export async function debit(D, uid, amt, { kind = 'spend', note = '', orderId = 0, admin = 0 } = {}) {
  amt = Math.round(amt); if (!(amt > 0)) return [];
  for (let attempt = 0; attempt < 3; attempt++) {
    const ls = await lots(D, uid);
    if (ls.reduce((a, l) => a + l.left, 0) < amt) return null;
    let need = amt; const taken = []; let clash = false;
    for (const l of ls) {
      if (!need) break;
      const t = Math.min(l.left, need);
      const r = await D.prepare('update wallet_lots set left=left-? where id=? and left>=?').bind(t, l.id, t).run();
      if (!r.meta.changes) { clash = true; break; }
      taken.push([l.id, t]); need -= t;
    }
    if (!clash && !need) { await D.prepare('insert into wallet_tx(user_id,delta,kind,note,order_id,admin_id) values(?,?,?,?,?,?)').bind(uid, -amt, kind, note, orderId, admin).run(); return taken; }
    for (const [id, t] of taken) await D.prepare('update wallet_lots set left=left+? where id=?').bind(t, id).run(); // someone else spent first: undo and retry
  }
  return null;
}
// Give back what an order used (cancelled / expired order). A lot that has expired meanwhile is returned as a fresh 1-month lot.
export async function restore(D, uid, takes, orderId, note = 'Refund of wallet money') {
  let total = 0;
  for (const [id, t] of takes || []) {
    const l = await D.prepare('select exp from wallet_lots where id=?').bind(id).first(); total += t;
    if (l && (!l.exp || l.exp > sqlNow())) await D.prepare('update wallet_lots set left=min(amount,left+?) where id=?').bind(t, id).run();
    else await D.prepare('insert into wallet_lots(user_id,amount,left,kind,note,exp) values(?,?,?,?,?,?)').bind(uid, t, t, 'refund', note, expAt(1)).run();
  }
  if (total) await D.prepare('insert into wallet_tx(user_id,delta,kind,note,order_id) values(?,?,?,?,?)').bind(uid, total, 'refund', note, orderId).run();
  return total;
}
// How much of the wallet an order may use: at most wallet_pct % of the customer's wallet balance (not of the order value), never more than what is left after the coupon, and coupon + wallet never above max_off.
export function walletUse(S, bal, afterCoupon, couponOff) {
  const byPct = Math.floor(bal * n(S, 'wallet_pct') / 100), mo = n(S, 'max_off'), room = mo ? Math.max(0, mo - couponOff) : Infinity;
  return Math.max(0, Math.min(bal, byPct, room, afterCoupon));
}

// ---- referral codes: first 4 letters of the first name + 100 (RAHU100); a taken code swaps its last letter
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rnd = s => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
export function refBase(name) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  let l = first.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4);
  while (l.length < 4) l += rnd(ALPHA);
  return l;
}
export async function ensureRefCode(D, user) {
  if (user.ref_code) return user.ref_code;
  const base = refBase(user.name);
  for (let i = 0; i < 40; i++) {
    const l = i === 0 ? base : i < 30 ? base.slice(0, 3) + rnd(ALPHA + '23456789') : Array.from({ length: 4 }, () => rnd(ALPHA)).join('');
    const code = l + '100';
    try {
      if (await D.prepare('select 1 from users where ref_code=?').bind(code).first()) continue;
      const r = await D.prepare("update users set ref_code=? where id=? and (ref_code='' or ref_code is null)").bind(code, user.id).run();
      if (r.meta.changes) return code;
      return (await D.prepare('select ref_code from users where id=?').bind(user.id).first())?.ref_code || '';
    } catch { /* unique clash: try the next one */ }
  }
  return '';
}
export const findReferrer = (D, code) => D.prepare('select id,email,name,wallet_off,ref_code from users where ref_code=?').bind(String(code || '').trim().toUpperCase()).first();
