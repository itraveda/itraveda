// Settings edited in Admin -> Settings. Stored as key/value rows in D1; the values below are used until a key is saved.
import { SITE } from './site.js';
export const DEFAULTS = {
  free_ship_over: '499',   // delivery is free when the order (after coupon) is at least this many rupees
  ship_fee: '99',          // delivery charge below that
  prepaid_pct: '5',        // % off when paying online (UPI / card / net banking); 0 = use the flat amount below
  prepaid_max: '500',      // online-payment discount can never be more than this many rupees (0 = no limit)
  prepaid_flat: '0',       // flat rupees off for paying online (used only when the % above is 0)
  test_on: '1',            // secret ₹1 payment-test coupon on/off (only accounts you allow in Admin -> Coupons can use it)
  test_code: 'PAYTEST1',   // the secret code (letters and numbers only); it only works for accounts you allow in Admin -> Coupons
  wallet_on: '1',          // Itraveda Wallet on/off
  signup_bonus: '100',     // rupees credited to every new account
  bonus_months: '3',       // signup bonus expires after this many months
  ref_on: '1',             // referral codes on/off
  ref_bonus: '100',        // rupees credited to BOTH the referrer and the friend (the friend gets this instead of the signup bonus, never both)
  ref_months: '3',         // referral credit expires after this many months
  ref_cap: '10',           // most referral rewards one person can earn
  ref_when: 'signup',      // 'signup' = referrer is paid when the friend signs up, 'first_order' = after the friend's first order
  wallet_pct: '50',        // an order may use at most this % of the customer's wallet balance
  max_off: '500',          // coupon + wallet together can never take off more than this many rupees per order
  bonus_ip_limit: '3',     // accounts per internet connection per day that get a bonus (stops bonus farming)
  social_instagram: '', social_facebook: '', social_youtube: '', social_x: '', social_telegram: '', social_pinterest: '', social_linkedin: '', social_whatsapp: '',
  sr_pickup: '',           // Shiprocket pickup location name (exactly as in your Shiprocket panel)
  pkg_kg: '0.3', pkg_l: '12', pkg_b: '10', pkg_h: '8', // parcel weight (kg per item) and size (cm) sent to Shiprocket
  hero_max: '4',           // how many hero products the home page slider shows (1 to 6)
  carriers: 'shiprocket,indiapost,delhivery,dtdc,bluedart,other'
};
export const SOCIALS = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['x', 'X (Twitter)'], ['telegram', 'Telegram'], ['pinterest', 'Pinterest'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp channel']];

let cache = { t: 0, v: null };
export async function getSettings(env, fresh) {
  if (!fresh && cache.v && Date.now() - cache.t < 30000) return cache.v;
  let rows = [];
  try { rows = (await env.DB.prepare('select k,v from settings').all()).results; } catch { /* table not created yet: defaults */ }
  const v = { ...DEFAULTS }; for (const r of rows) v[r.k] = r.v;
  applyStore(v);
  cache = { t: Date.now(), v };
  return v;
}
export const setting = async (env, k, v) => { await env.DB.prepare('insert into settings(k,v) values(?,?) on conflict(k) do update set v=excluded.v').bind(k, String(v)).run(); cache.t = 0; };
export const n = (S, k) => Math.max(0, Math.round(Number(S[k])) || 0);
export const on = (S, k) => S[k] === '1' || S[k] === 1 || S[k] === true;
// Only http(s) links are kept, so a saved link can never run script.
export const safeUrl = u => { u = String(u || '').trim().slice(0, 200); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };

// Pushes the delivery and online-payment numbers saved in Admin into SITE, so the server totals, the checkout, the cart bar,
// the product pages, the FAQ and the policy pages all show the same numbers.
export function applyStore(S) {
  const num = (k, d) => { const x = Number(S[k]); return Number.isFinite(x) && x >= 0 ? Math.round(x) : d; };
  SITE.freeShipOver = num('free_ship_over', 499);
  SITE.shipFee = num('ship_fee', 99);
  SITE.prepaid = { pct: Math.min(100, num('prepaid_pct', 5)), flat: num('prepaid_flat', 0), max: num('prepaid_max', 500) };
}
