/* Itraveda storefront script: cart, wishlist, search, checkout, account, forms. */
(() => {
'use strict';
const C = window.ITR || {};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }
};
const token = () => { try { return localStorage.getItem('itr_t') || ''; } catch { return ''; } };
const setToken = (t, name) => { try { t ? localStorage.setItem('itr_t', t) : localStorage.removeItem('itr_t'); name != null && localStorage.setItem('itr_name', name); } catch { /* ignore */ } };
const safeNext = () => { const n = new URLSearchParams(location.search).get('next') || ''; return /^\/[^/\\]/.test(n) ? n : '/account'; };
const load = (src, ok) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => { ok && ok(); res(); }; s.onerror = rej; document.head.append(s); });

/* ---------- ad tracking: remember where the visitor came from (last ad click, 30 days) ---------- */
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'adset_id', 'ad_id', 'fbclid'];
(() => { const q = new URLSearchParams(location.search), got = {}; UTM_KEYS.forEach(k => { const v = q.get(k); if (v) got[k] = v.slice(0, 120); }); if (Object.keys(got).length) store.set('itr_utm', { d: got, t: Date.now() }); })();
const utmGet = () => { const u = store.get('itr_utm', null); return u && u.d && Date.now() - u.t < 30 * 864e5 ? u.d : undefined; };
const fb = (e, d) => window.fbq && fbq('track', e, d);
const online = () => (C.pay || []).some(m => m !== 'cod');
const saveText = () => C.po && (C.po.pct ? C.po.pct + '%' : C.po.flat ? inr(C.po.flat) : '');
const prepaidOff = (base, m) => m === 'cod' || !C.po ? 0 : Math.max(0, Math.min(base, C.po.pct ? Math.floor(base * C.po.pct / 100) : (C.po.flat || 0)));

/* ---------- API ---------- */
const needsTs = new Set(['order', 'signup', 'login', 'review', 'contact', 'otp']);
function tsTok() {
  return new Promise(res => {
    if (!C.ts) return res('');
    const go = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);z-index:90'; document.body.append(d); window.turnstile.render(d, { sitekey: C.ts, appearance: 'interaction-only', callback: t => { res(t); d.remove(); }, 'error-callback': () => { res(''); d.remove(); } }); };
    window.turnstile ? go() : load('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', go).catch(() => res(''));
  });
}
async function api(path, body) {
  if (body && needsTs.has(path)) body.ts = await tsTok();
  try {
    const r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({ error: 'Unexpected response from the server' }));
    return r.ok ? j : { error: j.error || 'Something went wrong', status: r.status };
  } catch { return { error: 'Network problem. Please check your connection.' }; }
}
let _prods; const products = () => _prods ||= fetch('/api/products').then(r => r.json()).catch(() => (_prods = null, []));
let GIFT = null, giftTried = false; // gift box & pouch add-on, loaded the first time the cart is drawn
const loadGift = () => { if (giftTried || !C.gift) return; giftTried = true; products().then(a => { GIFT = (a || []).find(p => p.slug === C.gift && p.stock > 0) || null; if (GIFT) drawBody(); }); };

/* ---------- toast ---------- */
let tt; const toast = m => { const t = $('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
const say = (form, text, ok) => { const m = $('.msg', form); if (m) { m.textContent = text; m.className = 'msg ' + (ok ? 'ok' : 'err'); } };

/* ---------- cart ---------- */
const getCart = () => store.get('itr_cart', []);
const cartListeners = [];
function setCart(c) { store.set('itr_cart', c); counts(); drawBody(); cartListeners.forEach(f => f()); }
const sum = c => c.reduce((a, i) => a + i.p * i.q, 0);
function counts() {
  const n = getCart().reduce((a, i) => a + i.q, 0), cc = $('#cc'); if (cc) { cc.textContent = n; cc.hidden = !n; }
  const w = store.get('itr_wish', []), wc = $('#wc'); if (wc) { wc.textContent = w.length; wc.hidden = !w.length; }
  $$('.wish[data-wish]').forEach(b => { const on = w.includes(+b.dataset.wish); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function addToCart(d, qty = 1) {
  const c = getCart(), i = c.find(x => x.id == d.id);
  if (i) i.q = Math.min(10, i.q + qty); else c.push({ id: +d.id, n: d.n, p: +d.p, q: Math.min(10, qty), slug: d.slug, img: d.img });
  setCart(c);
  fb('AddToCart', { content_ids: [String(d.id)], content_name: d.n, content_type: 'product', value: +d.p * qty, currency: 'INR' });
  window.gtag && gtag('event', 'add_to_cart', { currency: 'INR', value: +d.p * qty, items: [{ item_id: d.id, item_name: d.n, price: +d.p, quantity: qty }] });
}
const thumb = i => i.img ? `<img src="${esc(i.img)}" alt="" loading="lazy">` : `<span style="font:600 26px Georgia;color:#6b1f2a">${esc((i.n || '?')[0])}</span>`;

/* ---------- shell: drawer, search, toast ---------- */
document.body.insertAdjacentHTML('beforeend', `<div class="scrim" data-close></div>
<aside class="drawer" id="drawer" aria-label="Shopping cart" aria-hidden="true"><header><h3>Your cart</h3><button class="x" data-close aria-label="Close cart">✕</button></header><div class="dbody" id="dbody"></div><div class="dfoot" id="dfoot"></div></aside>
<div class="sbox" id="sbox" role="dialog" aria-label="Search"><div class="wrap narrow"><input id="sq" type="search" placeholder="Search attars and perfumes" aria-label="Search" autocomplete="off"><div class="sres" id="sres"></div></div></div><div class="toast" role="status"></div>`);
const scrim = $('.scrim');
function closeAll() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#sbox').classList.remove('open'); scrim.classList.remove('open'); $('#mnav')?.classList.remove('open'); $('.menu-btn')?.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
function openPanel(which) {
  closeAll();
  if (which === 'menu') { const m = $('#mnav'); m.classList.add('open'); $('.menu-btn').setAttribute('aria-expanded', 'true'); return; }
  const el = which === 'cart' ? $('#drawer') : $('#sbox');
  el.classList.add('open'); scrim.classList.add('open'); document.body.style.overflow = 'hidden';
  if (which === 'cart') { drawBody(); el.setAttribute('aria-hidden', 'false'); }
  else setTimeout(() => $('#sq').focus(), 50);
}
function drawBody() {
  const c = getCart(), b = $('#dbody'), f = $('#dfoot'); if (!b) return;
  loadGift();
  if (!c.length) { b.innerHTML = '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="/shop">Browse fragrances</a></div>'; f.innerHTML = ''; return; }
  b.innerHTML = c.map((i, k) => `<div class="ci"><a class="th" href="/product/${esc(i.slug || '')}">${thumb(i)}</a><div><b>${esc(i.n)}</b><small>${inr(i.p)}</small><br><span class="stepper"><button data-act="dec" data-i="${k}" aria-label="Decrease">−</button><span>${i.q}</span><button data-act="inc" data-i="${k}" aria-label="Increase">+</button></span></div><div style="text-align:right"><b>${inr(i.p * i.q)}</b><br><button class="rm" data-act="rm" data-i="${k}">Remove</button></div></div>`).join('');
  const s = sum(c), left = C.free - s;
  const up = GIFT && c.some(i => i.id != GIFT.id) && !c.some(i => i.id == GIFT.id) ? `<div class="gift-up">🎁 <span><b>Make it a gift</b><small>Gift box &amp; pouch · ${inr(GIFT.price)}</small></span><button class="btn sm ghost" type="button" data-gift>Add</button></div>` : '';
  const pre = online() && saveText() ? `<p class="ship-note">Pay online at checkout and save ${saveText()}</p>` : '';
  f.innerHTML = `${up}<div class="bar"><i style="width:${Math.min(100, s / C.free * 100)}%"></i></div><p class="ship-note">${left > 0 ? `Add ${inr(left)} more for free shipping` : 'You have free shipping 🎉'}</p>${pre}<div class="sub"><span>Subtotal</span><b>${inr(s)}</b></div><a class="btn block" href="/checkout">Checkout</a>`;
}

/* ---------- global events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const o = t.closest('[data-open]'); if (o) { e.preventDefault(); const was = o.dataset.open === 'menu' && $('#mnav').classList.contains('open'); was ? closeAll() : openPanel(o.dataset.open); return; }
  if (t.closest('[data-close]')) return closeAll();
  const a = t.closest('[data-act]');
  if (a) { const c = getCart(), k = +a.dataset.i; if (a.dataset.act === 'rm') c.splice(k, 1); else if (a.dataset.act === 'inc') c[k].q = Math.min(10, c[k].q + 1); else if (--c[k].q < 1) c.splice(k, 1); setCart(c); return; }
  const gb = t.closest('[data-gift]');
  if (gb && GIFT) { addToCart({ id: GIFT.id, n: GIFT.name, p: GIFT.price, slug: GIFT.slug, img: GIFT.img || '' }); return; }
  const add = t.closest('.add');
  if (add) {
    const q = add.closest('.buy') ? +($('#qty')?.value || 1) : 1;
    addToCart(add.dataset, q); const old = add.textContent; add.textContent = 'Added ✓'; setTimeout(() => add.textContent = old, 1400);
    if (add.closest('.buy')) toast('Added to your cart'); else openPanel('cart');
    return;
  }
  const w = t.closest('[data-wish]');
  if (w) { e.preventDefault(); const l = store.get('itr_wish', []), id = +w.dataset.wish, k = l.indexOf(id); k < 0 ? l.push(id) : l.splice(k, 1); store.set('itr_wish', l); counts(); toast(k < 0 ? 'Saved to wishlist' : 'Removed from wishlist'); if ($('#wishlist')) wishPage($('#wishlist')); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

/* search */
let sT; $('#sq').addEventListener('input', e => { clearTimeout(sT); sT = setTimeout(async () => {
  const q = e.target.value.trim().toLowerCase(), r = $('#sres'); if (q.length < 2) { r.innerHTML = ''; return; }
  const hit = (await products() || []).filter(p => [p.name, p.name_hi, p.tagline, p.category].join(' ').toLowerCase().includes(q));
  const seen = new Set(), list = hit.filter(p => { const k = p.grp || p.id; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  r.innerHTML = list.map(p => `<a href="/product/${esc(p.slug)}"><span>${esc(p.name)} <small>${esc(p.category)}</small></span><b>${inr(p.price)}</b></a>`).join('') + `<a href="/shop?q=${encodeURIComponent(q)}"><span>See all results for “${esc(q)}”</span><b>→</b></a>`;
}, 180); });
$('#sq').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.value.trim()) location.href = '/shop?q=' + encodeURIComponent(e.target.value.trim()); });

/* ---------- forms: newsletter, contact, review ---------- */
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.matches('[data-subscribe]')) {
    e.preventDefault(); const r = await api('subscribe', { email: f.email.value }); r.error ? toast(r.error) : (toast('Thank you for subscribing'), f.reset());
  } else if (f.matches('[data-form="contact"]')) {
    e.preventDefault(); const b = $('button', f); b.disabled = true; const r = await api('contact', Object.fromEntries(new FormData(f))); b.disabled = false;
    r.error ? say(f, r.error) : (say(f, 'Thank you. We have received your message and will reply soon.', 1), f.reset());
  } else if (f.id === 'rv') {
    e.preventDefault(); const b = $('button', f); b.disabled = true; const d = Object.fromEntries(new FormData(f)); d.product_id = f.dataset.pid; const r = await api('review', d); b.disabled = false;
    r.error ? say(f, r.error) : (say(f, 'Thank you! Your review will appear after we approve it.', 1), f.reset());
  }
});

/* ---------- wishlist page ---------- */
async function wishPage(el) {
  const ids = store.get('itr_wish', []), all = await products() || [];
  const list = all.filter(p => ids.includes(p.id));
  el.innerHTML = list.length ? `<div class="grid">${list.map(p => `<article class="card"><a class="media" href="/product/${esc(p.slug)}">${p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}">` : `<span style="font:600 64px Georgia;color:#6b1f2a">${esc(p.name[0])}</span>`}</a><button class="wish on" data-wish="${p.id}" aria-label="Remove from wishlist">♥</button><div class="body"><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}${p.size ? ' ' + esc(p.size) : ''}</a></h3><p class="tag">${esc(p.tagline)}</p><div class="foot"><b class="price">${inr(p.price)}</b>${p.stock > 0 ? `<button class="btn sm add" data-id="${p.id}" data-n="${esc(p.name + (p.size ? ' ' + p.size : ''))}" data-p="${p.price}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add</button>` : '<span class="muted">Sold out</span>'}</div></div></article>`).join('')}</div>` : '<div class="empty"><p>Your wishlist is empty. Tap the heart on any fragrance to save it here.</p><a class="btn" href="/shop">Browse fragrances</a></div>';
}

/* ---------- checkout ---------- */
const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
const PAYN = { cod: 'Cash on Delivery', razorpay: 'UPI / Card / Net banking (Razorpay)', cashfree: 'UPI / Card / Net banking (Cashfree)' };

async function checkoutPage(el) {
  let cart = getCart(), coupon = '', disc = 0;
  if (cart.length) { // refresh prices and stock from the server so the customer sees real numbers
    const all = await products();
    if (all) { const before = JSON.stringify(cart); cart = cart.map(i => { const p = all.find(x => x.id == i.id); return p && p.stock > 0 ? { ...i, p: p.price, n: p.name + (p.size ? ' ' + p.size : ''), q: Math.min(i.q, p.stock, 10) } : null; }).filter(Boolean); if (JSON.stringify(cart) !== before) { store.set('itr_cart', cart); counts(); toast('We updated your cart with current prices and stock'); } }
  }
  if (!cart.length) { el.innerHTML = '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="/shop">Browse fragrances</a></div>'; return; }
  fb('InitiateCheckout', { content_ids: cart.map(i => String(i.id)), content_type: 'product', num_items: cart.reduce((a, i) => a + i.q, 0), value: sum(cart), currency: 'INR' });
  window.gtag && gtag('event', 'begin_checkout', { currency: 'INR', value: sum(cart), items: cart.map(i => ({ item_id: String(i.id), item_name: i.n, price: i.p, quantity: i.q })) });
  const saved = store.get('itr_addr', {});
  const v = k => esc(saved[k] || '');
  el.innerHTML = `<div class="co"><form class="box" id="cof" novalidate><h3>Delivery details</h3>
<div class="row2"><label>Full name<input name="name" required autocomplete="name" maxlength="80" value="${v('name')}"></label><label>Mobile number<input name="phone" required inputmode="numeric" autocomplete="tel" maxlength="14" value="${v('phone')}"></label></div>
<label>Email (for order updates)<input name="email" type="email" autocomplete="email" maxlength="120" value="${v('email')}"></label>
<label>House no., street, area<textarea name="line" rows="2" required maxlength="250" autocomplete="street-address">${v('line')}</textarea></label>
<div class="row2"><label>City<input name="city" required autocomplete="address-level2" maxlength="60" value="${v('city')}"></label><label>Pin code<input name="pin" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="postal-code" value="${v('pin')}"></label></div>
<label>State<select name="state" required><option value="">Select state</option>${STATES.map(s => `<option${s === saved.state ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
<h3 style="margin-top:18px">Payment</h3>${(C.pay || ['cod']).map((m, i) => `<label class="pay-opt"><input type="radio" name="method" value="${m}"${i === 0 ? ' checked' : ''}>${PAYN[m]}${m !== 'cod' && saveText() ? ` <span class="save">Save ${saveText()}</span>` : ''}</label>`).join('')}
<button class="btn block" id="place" style="margin-top:10px">Place order</button><p class="msg" role="alert"></p>
<p class="ship-note">${token() ? '' : `Want to track orders? <a href="/account?next=/checkout" style="text-decoration:underline">Sign in</a> (optional).`}</p></form>
<aside class="box co-sum"><h3>Order summary</h3><div id="sum"></div><div class="cpn"><input id="cpn" placeholder="Coupon code" autocomplete="off"><button class="btn ghost sm" id="capply" type="button">Apply</button></div><p class="msg" id="cmsg"></p></aside></div>`;
  const form = $('#cof'), totals = () => { const s = sum(getCart()), after = s - disc, ship = after >= C.free ? 0 : C.fee, off = prepaidOff(after, (form.elements.method && form.elements.method.value) || 'cod'); return { s, ship, off, total: after - off + ship }; };
  const drawSum = () => {
    const c = getCart(); if (!c.length) { checkoutPage(el); return; }
    const t = totals();
    $('#sum').innerHTML = `<table class="tbl">${c.map(i => `<tr><td>${esc(i.n)} × ${i.q}</td><td class="r">${inr(i.p * i.q)}</td></tr>`).join('')}${disc ? `<tr><td>Coupon ${esc(coupon)}</td><td class="r">−${inr(disc)}</td></tr>` : ''}${t.off ? `<tr><td>Online payment discount</td><td class="r">−${inr(t.off)}</td></tr>` : ''}<tr><td>Shipping</td><td class="r">${t.ship ? inr(t.ship) : 'Free'}</td></tr><tr class="tot"><td>Total</td><td class="r">${inr(t.total)}</td></tr></table><button class="linkb" type="button" data-open="cart">Edit cart</button>`;
  };
  const applyCoupon = async (quiet) => {
    const code = $('#cpn').value.trim(), m = $('#cmsg'); if (!code) { coupon = ''; disc = 0; drawSum(); return; }
    const r = await api('coupon', { code, subtotal: sum(getCart()) });
    if (r.error) { coupon = ''; disc = 0; if (!quiet) { m.textContent = r.error; m.className = 'msg err'; } } else { coupon = code.toUpperCase(); disc = r.discount; m.textContent = `Coupon applied: you save ${inr(disc)}`; m.className = 'msg ok'; }
    drawSum();
  };
  cartListeners.push(() => { if (!$('#cof')) return; coupon ? applyCoupon(true) : drawSum(); });
  $('#capply').onclick = () => applyCoupon(false); drawSum();
  form.addEventListener('change', e => { if (e.target.name === 'method') drawSum(); });

  form.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), btn = $('#place');
    if (!/^\d{6}$/.test(d.pin.trim())) return say(form, 'Enter a valid 6-digit pin code');
    if (!d.state) return say(form, 'Please select your state');
    store.set('itr_addr', { name: d.name, phone: d.phone, email: d.email, line: d.line, city: d.city, pin: d.pin, state: d.state });
    const body = { name: d.name, phone: d.phone, email: d.email, state: d.state, method: d.method, coupon, utm: utmGet(), addr: `${d.line.trim()}, ${d.city.trim()} - ${d.pin.trim()}`, items: getCart().map(i => ({ id: i.id, q: i.q })) };
    btn.disabled = true; btn.textContent = 'Placing order…'; say(form, '');
    const r = await api('order', body);
    const reset = () => { btn.disabled = false; btn.textContent = 'Place order'; };
    if (r.error) { say(form, r.error); return reset(); }
    const done = () => { location.href = '/order/' + r.ref; };
    try {
      if (r.oid) {
        await load('https://checkout.razorpay.com/v1/checkout.js');
        new Razorpay({ key: r.key, order_id: r.oid, amount: r.amount, currency: 'INR', name: 'Itraveda', prefill: { name: d.name, contact: d.phone, email: d.email }, theme: { color: '#6b1f2a' },
          handler: async x => { btn.textContent = 'Confirming payment…'; const v = await api('verify', { ref: r.ref, ...x }); v.error ? say(form, 'Payment received but confirmation is pending. Please check your order page shortly.') : 0; done(); },
          modal: { ondismiss: () => { say(form, 'Payment was not completed. Your order is held for 30 minutes; place the order again to retry.'); reset(); } } }).open();
      } else if (r.session) {
        await load('https://sdk.cashfree.com/js/v3/cashfree.js');
        Cashfree({ mode: r.mode || C.cf }).checkout({ paymentSessionId: r.session, redirectTarget: '_self' });
      } else done(); // the Purchase ad event is sent from the order page, for every payment method
    } catch { say(form, 'Could not open the payment window. Please try again.'); reset(); }
  };
}

/* ---------- account / auth ---------- */
function authView(el, onDone) {
  let mode = 'login', sent = false, vals = {};
  const today = new Date().toISOString().slice(0, 10);
  const draw = (note, bad) => {
    const signup = mode === 'signup', forgot = mode === 'forgot';
    el.innerHTML = `<div class="box"><div class="tabs" role="tablist">${['login', 'signup'].map(m => `<button type="button" role="tab" data-m="${m}" class="${m === mode || (forgot && m === 'login') ? 'on' : ''}">${m === 'login' ? 'Sign in' : 'Create account'}</button>`).join('')}</div>
<form id="af" novalidate>${signup ? '<label>Full name<input name="name" autocomplete="name" maxlength="60" required></label>' : ''}
<label>Email<input name="email" type="email" required autocomplete="email"></label>
${signup ? `<div class="row2"><label>Gender<select name="gender" required><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label><label>Date of birth<input name="dob" type="date" required max="${today}" min="1900-01-01" autocomplete="bday"></label></div>` : ''}
${forgot && !sent ? '' : `<label>${forgot ? 'New password' : 'Password'}<input name="password" type="password" required autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}">${mode !== 'login' ? '<small>At least 8 characters, with a letter and a number.</small>' : ''}</label>`}
${sent ? '<label>6-digit code from your email<input name="code" class="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' : ''}
<button class="btn block">${mode === 'login' ? 'Sign in' : signup ? (C.otp && !sent ? 'Send verification code' : 'Create account') : (sent ? 'Save new password' : 'Send reset code')}</button>
<p class="msg ${note && !bad ? 'ok' : ''}" role="alert">${note || ''}</p>${sent ? '<p class="center"><button type="button" class="linkb" id="rs">Did not get the code? Send again</button></p>' : ''}${mode === 'login' ? '<p class="center"><button type="button" class="linkb" data-m="forgot">Forgot password?</button></p>' : ''}${forgot ? '<p class="center"><button type="button" class="linkb" data-m="login">Back to sign in</button></p>' : ''}</form></div>`;
    $$('[data-m]', el).forEach(b => b.onclick = () => { mode = b.dataset.m; sent = false; vals = {}; draw(); });
    const f = $('#af');
    for (const k in vals) if (f.elements[k] && k !== 'code') f.elements[k].value = vals[k]; // keep what was typed
    const rs = $('#rs');
    if (rs) rs.onclick = async () => { rs.disabled = true; const r = await api('otp', { email: vals.email, purpose: mode === 'forgot' ? 'reset' : 'signup' }); draw(r.error || 'A new code has been sent. Check your inbox and spam folder.', !!r.error); };
    f.onsubmit = async e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)), btn = $('button.btn', f); btn.disabled = true;
      vals = { ...vals, ...d }; delete vals.code;
      let r;
      if (mode === 'login') {
        r = await api('login', d);
        if (!r.error) { setToken(r.token, (r.user.name || r.user.email).split(' ')[0]); return onDone(); }
      } else if (signup) {
        const miss = !d.name?.trim() ? 'Please enter your name' : !d.gender ? 'Please select your gender' : !d.dob ? 'Please enter your date of birth' : '';
        if (miss) { btn.disabled = false; return say(f, miss); }
        if (C.otp && !sent) { r = await api('otp', { email: d.email, purpose: 'signup' }); if (!r.error) { sent = true; return draw('We sent a 6-digit code to your email. It is valid for 10 minutes. Check spam too.'); } }
        else { r = await api('signup', d); if (!r.error) { setToken(r.token, (d.name || d.email).split(' ')[0]); return onDone(); } }
      } else if (!sent) {
        r = await api('otp', { email: d.email, purpose: 'reset' }); if (!r.error) { sent = true; return draw('If that email has an account, we sent a code. Enter it below with your new password.'); }
      } else {
        r = await api('reset', d); if (!r.error) { mode = 'login'; sent = false; vals = { email: d.email }; return draw('Password updated. You can sign in now.'); }
      }
      btn.disabled = false; say(f, r.error);
    };
  };
  draw();
}

async function accountPage(el) {
  const done = () => { const n = safeNext(); n === '/account' ? accountPage(el) : location.href = n; };
  if (!token()) return authView(el, done);
  const [me, orders] = await Promise.all([api('me'), api('my-orders')]);
  if (me.error) { setToken(''); return authView(el, done); }
  const cls = s => ['paid', 'placed', 'shipped', 'delivered'].includes(s) ? 'ok' : ['cancelled', 'expired'].includes(s) ? 'bad' : '';
  const today = new Date().toISOString().slice(0, 10), opt = (v, t) => `<option value="${v}"${me.gender === v ? ' selected' : ''}>${t}</option>`;
  el.innerHTML = `<div class="box" style="margin-top:0"><p style="margin:0"><b>${esc(me.name || 'Welcome')}</b><br><span class="muted">${esc(me.email)}</span></p><p style="margin:12px 0 0"><button class="btn ghost sm" id="lo">Sign out</button>${me.role === 'admin' ? ' <a class="btn sm" href="/admin.html">Admin panel</a>' : ''}</p></div>
<h2 style="margin-top:28px">My orders</h2>${Array.isArray(orders) && orders.length ? orders.map(o => `<div class="ord"><div><b>${esc(o.no)}</b> <span class="pill ${cls(o.status)}">${esc(o.status)}</span><br><small class="muted">${esc(o.created)} UTC · ${JSON.parse(o.items).map(i => esc(i.n) + ' × ' + i.q).join(', ')}${o.track ? ' · Tracking: ' + esc(o.track) : ''}</small></div><div class="r"><b>${inr(o.total)}</b><br><a href="/order/${esc(o.ref)}" style="text-decoration:underline">View</a> · <a href="/invoice/${esc(o.ref)}" style="text-decoration:underline">Invoice</a></div></div>`).join('') : '<p class="muted">No orders yet.</p>'}
<h2 style="margin-top:28px">My details</h2>
<div class="box" style="margin-top:12px"><form id="pf" novalidate><label>Full name<input name="name" maxlength="60" required value="${esc(me.name || '')}"></label>
<div class="row2"><label>Gender<select name="gender" required><option value="">Select</option>${opt('male', 'Male')}${opt('female', 'Female')}${opt('other', 'Other')}</select></label><label>Date of birth<input name="dob" type="date" required max="${today}" min="1900-01-01" value="${esc(me.dob || '')}"></label></div>
<label>Email<input value="${esc(me.email)}" disabled></label><button class="btn">Save details</button><p class="msg" role="alert"></p></form></div>
<h2 style="margin-top:28px">Change password</h2>
<div class="box" style="margin-top:12px"><form id="wf" novalidate><label>Current password<input name="current" type="password" autocomplete="current-password" required></label>
<label>New password<input name="password" type="password" autocomplete="new-password" required><small>At least 8 characters, with a letter and a number. You will stay signed in here and be signed out on other devices.</small></label><button class="btn">Update password</button><p class="msg" role="alert"></p></form></div>`;
  $('#lo').onclick = () => { setToken(''); try { localStorage.removeItem('itr_name'); } catch { /* ignore */ } location.href = '/'; };
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, btn = $('button.btn', f); btn.disabled = true;
    const r = await api('profile', Object.fromEntries(new FormData(f))); btn.disabled = false;
    if (r.error) return say(f, r.error);
    try { localStorage.setItem('itr_name', r.name.split(' ')[0]); } catch { /* ignore */ }
    say(f, 'Your details have been saved.', 1);
  };
  $('#wf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, btn = $('button.btn', f); btn.disabled = true;
    const r = await api('password', Object.fromEntries(new FormData(f))); btn.disabled = false;
    if (r.error) return say(f, r.error);
    setToken(r.token, (me.name || me.email).split(' ')[0]); f.reset(); say(f, 'Password updated. Other devices have been signed out.', 1);
  };
}

/* ---------- boot ---------- */
counts();
const who = $('.who'); if (who && token()) { try { who.textContent = localStorage.getItem('itr_name') || ''; who.hidden = !who.textContent; } catch { /* ignore */ } }
if ($('#checkout')) checkoutPage($('#checkout'));
if ($('#account')) accountPage($('#account'));
if ($('#wishlist')) wishPage($('#wishlist'));
if ($('[data-order-done]')) { store.set('itr_cart', []); counts(); }

if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -40px' }); $$('.reveal').forEach(n => io.observe(n)); }
else $$('.reveal').forEach(n => n.classList.add('in'));

if (C.wa) { const w = document.createElement('a'); w.className = 'wa'; w.target = '_blank'; w.rel = 'noopener'; w.href = 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent('Hello Itraveda, I would like to know more about your attars.'); w.textContent = 'Chat on WhatsApp'; document.body.append(w); }
if (C.ga) { window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', C.ga); load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga)).catch(() => {}); }
if (C.px) { const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; load('https://connect.facebook.net/en_US/fbevents.js').catch(() => {}); fbq('init', C.px); fbq('track', 'PageView'); }

/* ---------- ad events: ViewContent (product page), Purchase (order page); InitiateCheckout is in checkoutPage ---------- */
const vc = $('[data-vc]');
if (vc) { const d = vc.dataset; fb('ViewContent', { content_ids: [d.id], content_name: d.n, content_type: 'product', content_category: d.cat, value: +d.p, currency: 'INR' }); window.gtag && gtag('event', 'view_item', { currency: 'INR', value: +d.p, items: [{ item_id: d.id, item_name: d.n, price: +d.p }] }); }
const od = $('[data-order-done]');
if (od && od.dataset.new === '1') { // a just-placed order, counted once per browser
  const seen = store.get('itr_pur', []), d = od.dataset;
  if (!seen.includes(d.ref)) { store.set('itr_pur', [...seen, d.ref].slice(-20)); fb('Purchase', { value: +d.total, currency: 'INR', content_ids: d.ids.split(','), content_type: 'product', num_items: +d.n }); window.gtag && gtag('event', 'purchase', { transaction_id: d.ref, currency: 'INR', value: +d.total }); }
}
const pp = $('[data-prepaid]'); if (pp && online() && saveText()) { $('span', pp).textContent = 'Pay online (UPI / card) and save ' + saveText(); pp.hidden = false; }
})();
