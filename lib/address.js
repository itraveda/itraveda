// Delivery details rules, so a courier can always reach the customer. Used by checkout (server) and mirrored in app.js.
const SAME = /^(.)\1+$/u; // one character repeated, like aaaaaa or 1111111
const FAKE_PHONES = new Set(['1234567890', '0123456789', '9876543210', '9123456789', '8123456789', '7123456789', '6123456789']);
export const cleanPhone = p => String(p || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');

export function phoneError(p) {
  p = cleanPhone(p);
  if (!/^[6-9]\d{9}$/.test(p)) return 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9)';
  if (SAME.test(p) || FAKE_PHONES.has(p) || new Set(p).size < 4) return 'Please enter your real mobile number so the courier can reach you';
  return '';
}
export function nameError(s) {
  s = String(s || '').trim();
  if (s.length < 2 || (s.match(/\p{L}/gu) || []).length < 2) return 'Please enter your full name';
  if (/\d/.test(s) || SAME.test(s.replace(/\s/g, ''))) return 'Please enter your real name (letters only)';
  return '';
}
export function lineError(s) {
  s = String(s || '').trim();
  if (s.length < 6) return 'Enter your house / flat number and street (at least 6 characters)';
  if (!/[A-Za-z\u0900-\u097F]/.test(s) || SAME.test(s.replace(/\s/g, '')) || /^\d+$/.test(s)) return 'Please enter a proper address with house number and street name';
  return '';
}
export const cityError = s => (String(s || '').trim().match(/\p{L}/gu) || []).length < 2 || /\d/.test(s) ? 'Enter your city or town' : '';
export const pinError = p => /^[1-9]\d{5}$/.test(String(p || '').trim()) ? '' : 'Enter a valid 6-digit pin code';

// Old and new official names of the same state, so a valid pin is never refused because of a spelling.
const ALIAS = { 'orissa': 'odisha', 'uttaranchal': 'uttarakhand', 'pondicherry': 'puducherry', 'andaman and nicobar': 'andaman and nicobar islands', 'dadra and nagar haveli': 'dadra and nagar haveli and daman and diu', 'daman and diu': 'dadra and nagar haveli and daman and diu', 'jammu and kashmir': 'jammu and kashmir', 'ladakh': 'jammu and kashmir' };
const norm = s => { s = String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); return ALIAS[s] || s; };
export const sameState = (a, b) => norm(a) === norm(b);

// India Post pin directory. Returns {state, city} when found, {bad:true} when the pin does not exist, null when the service is unreachable (checkout then accepts the pin).
export async function pinLookup(pin) {
  try {
    const r = await fetch('https://api.postalpincode.in/pincode/' + encodeURIComponent(pin), { signal: AbortSignal.timeout(3500) });
    const j = (await r.json())?.[0];
    if (j?.Status === 'Success' && j.PostOffice?.length) return { state: j.PostOffice[0].State, city: j.PostOffice[0].District, area: j.PostOffice[0].Name };
    if (j && /no records/i.test(j.Message || '')) return { bad: true };
  } catch { /* unreachable */ }
  return null;
}
