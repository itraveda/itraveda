// Carriers, tracking links and the Shiprocket connection. Add SR_EMAIL and SR_PASSWORD (a Shiprocket API user) in Pages variables to switch Shiprocket on.
import { orderNo } from './site.js';
import { getSettings, setting, n } from './settings.js';

export const CARRIERS = {
  shiprocket: { name: 'Shiprocket', url: a => `https://shiprocket.co/tracking/${encodeURIComponent(a)}` },
  indiapost: { name: 'India Post', url: () => 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
  delhivery: { name: 'Delhivery', url: a => `https://www.delhivery.com/track/package/${encodeURIComponent(a)}` },
  dtdc: { name: 'DTDC', url: () => 'https://www.dtdc.in/tracking.asp' },
  bluedart: { name: 'Blue Dart', url: () => 'https://www.bluedart.com/tracking' },
  other: { name: 'Other courier', url: () => '' }
};
// 'shiprocket:Delhivery' -> 'Shiprocket (Delhivery)', 'other:Local courier' -> 'Local courier'
export const carrierName = c => { const [k, rest] = String(c || '').split(':'); return k === 'other' ? (rest || 'Other courier') : (CARRIERS[k]?.name || k || '') + (rest ? ` (${rest})` : ''); };
// the link a customer taps: the one you pasted for this order, else the carrier's own tracking page
export const trackLink = o => o.track_url || (o.track && CARRIERS[String(o.carrier || '').split(':')[0]]?.url(o.track)) || '';
export const httpUrl = u => { u = String(u || '').trim().slice(0, 300); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };

// ---------------------------------------------------------------- Shiprocket
const BASE = 'https://apiv2.shiprocket.in/v1/external';
export const srOn = env => !!(env.SR_EMAIL && env.SR_PASSWORD);
async function srToken(env, force) {
  if (!force) { const S = await getSettings(env); try { const t = JSON.parse(S._sr_token || 'null'); if (t && t.exp > Date.now()) return t.t; } catch { /* login again */ } }
  const r = await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: env.SR_EMAIL, password: env.SR_PASSWORD }) });
  const j = await r.json().catch(() => ({}));
  if (!j.token) throw new Error(j.message || 'Shiprocket login failed. Check SR_EMAIL and SR_PASSWORD (use an API user).');
  await setting(env, '_sr_token', JSON.stringify({ t: j.token, exp: Date.now() + 8 * 864e5 }));
  return j.token;
}
export async function sr(env, method, path, body) {
  if (!srOn(env)) throw new Error('Shiprocket is not connected. Add SR_EMAIL and SR_PASSWORD in Cloudflare Pages variables.');
  for (let i = 0; i < 2; i++) {
    const tok = await srToken(env, i === 1);
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401 && i === 0) continue;
    return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
  }
}
const srErr = j => String(j?.message || Object.values(j?.errors || {}).flat().join(' ') || 'Shiprocket did not accept the request').slice(0, 300);

// Create the order in Shiprocket from the stored order (every field comes from the checkout form) and assign a courier + AWB.
export async function srShip(env, o) {
  const S = await getSettings(env);
  if (!S.sr_pickup) throw new Error('Set the Shiprocket pickup location name in Admin → Settings first.');
  const items = JSON.parse(o.items || '[]'), units = items.reduce((a, i) => a + i.q, 0) || 1, parts = String(o.name || '').trim().split(/\s+/);
  const payload = {
    order_id: orderNo(o.id), order_date: String(o.created || '').slice(0, 16) || new Date().toISOString().slice(0, 16).replace('T', ' '), pickup_location: S.sr_pickup,
    billing_customer_name: parts[0] || 'Customer', billing_last_name: parts.slice(1).join(' '), billing_address: o.addr1 || o.addr, billing_address_2: o.addr2 || '',
    billing_city: o.city || '', billing_pincode: o.pin || '', billing_state: o.state || '', billing_country: 'India', billing_email: o.email || '', billing_phone: o.phone, shipping_is_billing: true,
    order_items: items.map(i => ({ name: i.n, sku: 'ITR-' + i.id, units: i.q, selling_price: i.p, discount: '', tax: '', hsn: env.HSN || '' })),
    payment_method: o.method === 'cod' ? 'COD' : 'Prepaid', shipping_charges: o.ship || 0, sub_total: o.total,
    length: n(S, 'pkg_l') || 12, breadth: n(S, 'pkg_b') || 10, height: n(S, 'pkg_h') || 8, weight: Math.round((Number(S.pkg_kg) || 0.3) * units * 100) / 100
  };
  let shipmentId = o.sr_shipment_id, srOrder = o.sr_order_id;
  if (!shipmentId) {
    const c = await sr(env, 'POST', '/orders/create/adhoc', payload);
    if (!c.ok || !c.json.shipment_id) throw new Error(srErr(c.json));
    shipmentId = String(c.json.shipment_id); srOrder = String(c.json.order_id || '');
  }
  const a = await sr(env, 'POST', '/courier/assign/awb', { shipment_id: shipmentId });
  const d = a.json?.response?.data;
  if (!a.ok || !d?.awb_code) throw new Error(srErr(a.json?.response?.data ? a.json : { message: a.json?.message || 'Order created in Shiprocket, but no courier could be assigned yet. Open it in Shiprocket to pick a courier.' }) + ` (order created: ${srOrder})`);
  return { shipmentId, srOrder, awb: String(d.awb_code), courier: String(d.courier_name || '') };
}
export async function srTrack(env, awb) {
  const r = await sr(env, 'GET', '/courier/track/awb/' + encodeURIComponent(awb));
  const t = r.json?.tracking_data;
  if (!r.ok || !t) return null;
  return { status: String(t.shipment_status_text || t.track_status || '').slice(0, 80) || '', etd: t.etd || '', activities: (t.shipment_track_activities || []).slice(0, 25).map(a => ({ date: a.date, activity: a['sr-status-label'] || a.activity, location: a.location })) };
}
// Shiprocket status text -> our order status
export const orderStatusFor = s => { s = String(s || '').toUpperCase(); return s === 'DELIVERED' ? 'delivered' : ['PICKED UP', 'IN TRANSIT', 'OUT FOR DELIVERY', 'SHIPPED', 'REACHED AT DESTINATION HUB'].includes(s) ? 'shipped' : ''; };
