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
const saveText = () => C.po && (C.po.pct ? C.po.pct + '%' + (C.po.max ? ' (up to ' + inr(C.po.max) + ')' : '') : C.po.flat ? inr(C.po.flat) : '');
const prepaidOff = (base, m) => m === 'cod' || !C.po ? 0 : Math.max(0, Math.min(base, C.po.max || Infinity, C.po.pct ? Math.floor(base * C.po.pct / 100) : (C.po.flat || 0)));

/* ---------- API ---------- */
const needsTs = new Set(['order', 'signup', 'login', 'review', 'contact', 'otp', 'notify-stock']);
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
const saved = c => c.reduce((a, i) => a + (i.m > i.p ? (i.m - i.p) * i.q : 0), 0); // total saved against MRP
function counts() {
  const n = getCart().reduce((a, i) => a + i.q, 0), cc = $('#cc'); if (cc) { cc.textContent = n; cc.hidden = !n; }
  const w = store.get('itr_wish', []), wc = $('#wc'); if (wc) { wc.textContent = w.length; wc.hidden = !w.length; }
  $$('.wish[data-wish]').forEach(b => { const on = w.includes(+b.dataset.wish); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function addToCart(d, qty = 1) {
  const c = getCart(), i = c.find(x => x.id == d.id);
  if (i) i.q = Math.min(10, i.q + qty); else c.push({ id: +d.id, n: d.n, p: +d.p, m: +d.m || 0, q: Math.min(10, qty), slug: d.slug, img: d.img });
  setCart(c);
  fb('AddToCart', { content_ids: [String(d.id)], content_name: d.n, content_type: 'product', value: +d.p * qty, currency: 'INR' });
  window.gtag && gtag('event', 'add_to_cart', { currency: 'INR', value: +d.p * qty, items: [{ item_id: d.id, item_name: d.n, price: +d.p, quantity: qty }] });
}
const AV = (document.currentScript && new URL(document.currentScript.src).searchParams.get('v')) || '27';
const pimg = (u, k = '') => { u = String(u || ''); const m = /^\/products\/([\w.-]+?)(?:-(?:sm|th))?\.(?:webp|jpg)$/.exec(u); if (m) return `/products/${m[1]}${k ? '-' + k : ''}.webp?v=${AV}`; const n = /^\/img\/(p-[a-f0-9-]{36})(?:-(?:sm|th))?\.(webp|jpg)$/.exec(u); return n ? `/img/${n[1]}${k ? '-' + k : ''}.${n[2]}` : u; };
const thumb = i => i.img ? `<img src="${esc(pimg(i.img, 'th'))}" alt="" loading="lazy">` : `<span style="font:600 26px Georgia;color:#590007">${esc((i.n || '?')[0])}</span>`;

/* ---------- shell: drawer, search, toast ---------- */
document.body.insertAdjacentHTML('beforeend', `<div class="scrim" data-close></div>
<aside class="drawer" id="drawer" aria-label="Shopping cart" aria-hidden="true"><header><h3>Your cart</h3><button class="x" data-close aria-label="Close cart">✕</button></header><div class="dbody" id="dbody"></div><div class="dfoot" id="dfoot"></div></aside>
<div class="sbox" id="sbox" role="dialog" aria-label="Search"><div class="wrap narrow"><input id="sq" type="search" placeholder="Search attars and perfumes" aria-label="Search" autocomplete="off"><div class="sres" id="sres"></div></div></div><div class="toast" role="status"></div>`);
const scrim = $('.scrim');
function closeAll() { const mo = $('#mnav')?.classList.contains('open'); $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#sbox').classList.remove('open'); scrim.classList.remove('open'); $('#mnav')?.classList.remove('open'); $('.menu-btn')?.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (mo && $('#mnav').contains(document.activeElement)) $('.menu-btn')?.focus(); }
function openPanel(which) {
  closeAll();
  if (which === 'menu') { const m = $('#mnav'); m.classList.add('open'); $('.menu-btn').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; setTimeout(() => $('.mn-top .icon-btn', m)?.focus(), 60); return; }
  const el = which === 'cart' ? $('#drawer') : $('#sbox');
  el.classList.add('open'); scrim.classList.add('open'); document.body.style.overflow = 'hidden';
  if (which === 'cart') { drawBody(); el.setAttribute('aria-hidden', 'false'); }
  else setTimeout(() => $('#sq').focus(), 50);
}
function drawBody() {
  const c = getCart(), b = $('#dbody'), f = $('#dfoot'); if (!b) return;
  loadGift();
  if (!c.length) { b.innerHTML = '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="/shop">Browse fragrances</a></div>'; f.innerHTML = ''; return; }
  b.innerHTML = c.map((i, k) => `<div class="ci"><a class="th" href="/product/${esc(i.slug || '')}">${thumb(i)}</a><div><b>${esc(i.n)}</b><small>${inr(i.p)}${i.m > i.p ? ` <s>${inr(i.m)}</s>` : ''}</small><br><span class="stepper"><button data-act="dec" data-i="${k}" aria-label="Decrease">−</button><span>${i.q}</span><button data-act="inc" data-i="${k}" aria-label="Increase">+</button></span></div><div style="text-align:right"><b>${inr(i.p * i.q)}</b><br><button class="rm" data-act="rm" data-i="${k}">Remove</button></div></div>`).join('');
  const s = sum(c), left = C.free - s;
  const up = GIFT && c.some(i => i.id != GIFT.id) && !c.some(i => i.id == GIFT.id) ? `<div class="gift-up">🎁 <span><b>Make it a gift</b><small>Gift box &amp; pouch · ${inr(GIFT.price)}</small></span><button class="btn sm ghost" type="button" data-gift>Add</button></div>` : '';
  const pre = online() && saveText() ? `<p class="ship-note">Pay online at checkout and save ${saveText()}</p>` : '';
  const sv = saved(c), cpn = C.cp && s > C.cp.off ? `<p class="ship-note cp-note">Use code <b>${esc(C.cp.code)}</b> at checkout for ${inr(C.cp.off)} off</p>` : '';
  f.innerHTML = `${up}<div class="bar"><i style="width:${Math.min(100, s / C.free * 100)}%"></i></div><p class="ship-note">${left > 0 ? `Add ${inr(left)} more for free shipping` : 'You have free shipping 🎉'}</p>${cpn}${pre}${sv ? `<p class="save-note">You save ${inr(sv)} on MRP</p>` : ''}<div class="sub"><span>Subtotal</span><b>${inr(s)}</b></div><a class="btn block" href="/checkout">Checkout</a>`;
}

/* ---------- global events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const cc = t.closest('[data-copy]');
  if (cc) { const code = cc.dataset.copy, done = () => { toast('Code ' + code + ' copied'); const o = cc.textContent; cc.textContent = 'Copied ✓'; setTimeout(() => cc.textContent = o, 1600); }; (navigator.clipboard ? navigator.clipboard.writeText(code).then(done, done) : done()); return; }
  if ($('#mnav')?.classList.contains('open') && (t.closest('#mnav a') || !t.closest('.site-header, #mnav'))) closeAll();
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
{ // keep Tab inside the open menu, and close it if the screen becomes wide
  document.addEventListener('keydown', e => {
    const m = $('#mnav'); if (e.key !== 'Tab' || !m || !m.classList.contains('open')) return;
    const f = $$('a[href],button', m), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  matchMedia('(min-width:981px)').addEventListener('change', e => { if (e.matches) closeAll(); });
}

/* ---------- product cards: flip (button) and tilt + glare (mouse only) ---------- */
{
  const cn = navigator.connection, calm = matchMedia('(prefers-reduced-motion:reduce)').matches || !!(cn && (cn.saveData || /2g/.test(cn.effectiveType || '')));
  if (calm) document.documentElement.classList.add('calm');
  const fine = !calm && matchMedia('(hover:hover) and (pointer:fine)').matches;
  let open = null, hot = null, raf = 0, drag = null;
  const rest = f => { f.classList.remove('tl'); ['--rx', '--ry'].forEach(k => f.style.removeProperty(k)); };
  const flip = (f, on) => {
    rest(f); if (hot === f) hot = null; f.classList.toggle('on', on);
    const b = $('.fbtn', f); b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? 'Show photo' : 'Show notes and sizes'); const lb = $('span', b); if (lb) lb.textContent = on ? 'Photo' : 'Flip';
    if (on) open = f; else if (open === f) open = null;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.fbtn'), f = b && b.closest('.flip');
    if (open && open !== f && !e.target.closest('.flip')) flip(open, false);
    if (!b) return;
    if (open && open !== f) flip(open, false);
    flip(f, !f.classList.contains('on'));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { const f = open; flip(f, false); $('.fbtn', f).focus(); } });
  if (fine) {
    document.addEventListener('pointermove', e => {
      if (drag) return;
      const f = e.pointerType === 'mouse' && e.target.closest ? e.target.closest('.flip') : null;
      if (hot && hot !== f) { rest(hot); hot = null; }
      if (!f || f.classList.contains('on')) return;
      hot = f; if (raf) return;
      const x = e.clientX, y = e.clientY;
      raf = requestAnimationFrame(() => {
        raf = 0; if (hot !== f) return;
        const r = f.getBoundingClientRect(), px = (x - r.left) / r.width, py = (y - r.top) / r.height, st = f.style;
        f.classList.add('tl'); st.setProperty('--ry', ((px - .5) * 14).toFixed(1) + 'deg'); st.setProperty('--rx', ((.5 - py) * 14).toFixed(1) + 'deg'); st.setProperty('--gx', (px * 100).toFixed(0) + '%'); st.setProperty('--gy', (py * 100).toFixed(0) + '%');
      });
    }, { passive: true });
    document.addEventListener('pointerout', e => { if (!e.relatedTarget && hot) { rest(hot); hot = null; } });
  }
  // Product page: drag the photo (finger or mouse) and it tilts toward the pointer; let go and it settles back. Vertical swipes still scroll the page.
  const pf = !calm && $('.pdp-flip'), pface = pf && $('.ff', pf);
  if (pface) {
    const tilt = e => {
      const r = pf.getBoundingClientRect(), px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), st = pf.style;
      pf.classList.add('tl'); st.setProperty('--ry', ((px - .5) * 44).toFixed(1) + 'deg'); st.setProperty('--rx', ((.5 - py) * 26).toFixed(1) + 'deg'); st.setProperty('--gx', (px * 100).toFixed(0) + '%'); st.setProperty('--gy', (py * 100).toFixed(0) + '%');
    };
    const end = e => { if (!drag || (e && e.pointerId !== drag)) return; drag = null; pf.classList.remove('dg'); rest(pf); };
    pface.addEventListener('pointerdown', e => {
      if (e.button || pf.classList.contains('on')) return;
      drag = e.pointerId; pf.classList.add('dg'); try { pface.setPointerCapture(e.pointerId); } catch { /* ok */ } tilt(e);
    });
    pface.addEventListener('pointermove', e => { if (drag === e.pointerId) tilt(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => pface.addEventListener(n, end));
  }
}

/* ---------- home: collections fan like a deck ---------- */
{
  const calm = document.documentElement.classList.contains('calm');
  const deck = $('[data-deck]'), tiles = deck ? $$('.tile', deck) : [];
  if (deck && !calm && tiles.length) {
    let raf = 0;
    const wideMq = matchMedia('(min-width:1100px)');
    const fan = () => {
      raf = 0;
      if (wideMq.matches) { tiles.forEach(t => { t.style.transform = ''; t.style.zIndex = ''; }); deck.classList.remove('fan'); return; }
      deck.classList.add('fan');
      // read first (untransformed geometry, so the fan cannot feed back into itself), then write
      const mid = deck.scrollLeft + deck.clientWidth / 2;
      const ds = tiles.map(t => Math.max(-2.5, Math.min(2.5, (t.offsetLeft + t.offsetWidth / 2 - mid) / t.offsetWidth)));
      tiles.forEach((t, i) => {
        const d = ds[i], m = Math.abs(d);
        t.style.transform = `rotateY(${(-d * 12).toFixed(1)}deg) translateZ(${(-m * 40).toFixed(0)}px) scale(${(1 - m * .04).toFixed(3)})`; t.style.zIndex = 10 - Math.round(m * 2);
      });
    };
    const q = () => { if (!raf) raf = requestAnimationFrame(fan); };
    deck.addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); fan();
  }
}

/* search */
let sT; $('#sq').addEventListener('input', e => { clearTimeout(sT); sT = setTimeout(async () => {
  const q = e.target.value.trim().toLowerCase(), r = $('#sres'); if (q.length < 2) { r.innerHTML = ''; return; }
  const hit = (await products() || []).filter(p => [p.name, p.name_hi, p.tagline, p.category, p.scent, p.size].join(' ').toLowerCase().includes(q));
  const low = new Map(); hit.forEach(p => { const k = p.grp || p.id, c = low.get(k); if (!c || p.price < c.price) low.set(k, { ...p, n: (c ? c.n : 0) + 1 }); else c.n++; });
  const list = [...low.values()].slice(0, 8);
  r.innerHTML = list.map(p => `<a href="/product/${esc(p.slug)}"><span>${esc(p.name)} <small>${esc(p.category)}${p.n > 1 ? ' · ' + p.n + (p.grp === 'diffuser' ? ' varieties' : ' sizes') : p.size ? ' · ' + esc(p.size) : ''}</small></span><b>${p.n > 1 ? '<small>From </small>' : ''}${inr(p.price)}</b></a>`).join('') + `<a href="/shop?q=${encodeURIComponent(q)}"><span>See all results for “${esc(q)}”</span><b>→</b></a>`;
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
  el.innerHTML = list.length ? `<div class="grid">${list.map(p => `<article class="card"><a class="media" href="/product/${esc(p.slug)}">${p.img ? `<img src="${esc(pimg(p.img, 'sm'))}" alt="${esc(p.name)}">` : `<span style="font:600 64px Georgia;color:#590007">${esc(p.name[0])}</span>`}</a><button class="wish on" data-wish="${p.id}" aria-label="Remove from wishlist">♥</button><div class="body"><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}${p.size ? ' ' + esc(p.size) : ''}</a></h3><p class="tag">${esc(p.tagline)}</p><div class="foot"><span class="pr"><b class="price">${inr(p.price)}</b>${p.mrp > p.price ? ` <s class="mrp">${inr(p.mrp)}</s>` : ''}</span>${p.stock > 0 ? `<button class="btn sm add" data-id="${p.id}" data-n="${esc(p.name + (p.size ? ' ' + p.size : ''))}" data-p="${p.price}" data-m="${p.mrp || 0}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add</button>` : '<span class="muted">Sold out</span>'}</div></div></article>`).join('')}</div>` : '<div class="empty"><p>Your wishlist is empty. Tap the heart on any fragrance to save it here.</p><a class="btn" href="/shop">Browse fragrances</a></div>';
}

/* ---------- delivery details rules (same as the server) ---------- */
const rep1 = x => /^(.)\1+$/u.test(x.replace(/\s/g, ''));
const fixPhone = p => String(p || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
const FAKEP = ['1234567890', '0123456789', '9876543210', '9123456789', '8123456789', '7123456789', '6123456789'];
const checks = {
  name: v => { v = v.trim(); return v.length < 2 || (v.match(/\p{L}/gu) || []).length < 2 ? 'Please enter your full name' : /\d/.test(v) || rep1(v) ? 'Please enter your real name (letters only)' : ''; },
  phone: v => { v = fixPhone(v); return !/^[6-9]\d{9}$/.test(v) ? 'Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9)' : rep1(v) || FAKEP.includes(v) || new Set(v).size < 4 ? 'Please enter your real mobile number so the courier can reach you' : ''; },
  line1: v => { v = v.trim(); return v.length < 6 ? 'Enter your house / flat number and street (at least 6 characters)' : !/[A-Za-z\u0900-\u097F]/.test(v) || rep1(v) || /^\d+$/.test(v) ? 'Please enter a proper address with house number and street name' : ''; },
  city: v => (v.trim().match(/\p{L}/gu) || []).length < 2 || /\d/.test(v) ? 'Enter your city or town' : '',
  pin: v => /^[1-9]\d{5}$/.test(v.trim()) ? '' : 'Enter a valid 6-digit pin code',
  state: v => v ? '' : 'Please select your state'
};
try { const q = new URLSearchParams(location.search).get('ref'); if (q) store.set('itr_ref', q.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14)); } catch { /* ignore */ }
const walletShare = (code, bonus) => `https://wa.me/?text=${encodeURIComponent(`I use Itraveda for authentic attar and perfume. Join with my code ${code} and get ₹${bonus} in your Itraveda Wallet: ${location.origin}/account?ref=${code}`)}`;

/* ---------- checkout ---------- */
const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
const PAYN = { cod: 'Cash on Delivery', razorpay: 'UPI / Card / Net banking (Razorpay)', cashfree: 'UPI / Card / Net banking (Cashfree)' };

async function checkoutPage(el) {
  let cart = getCart(), coupon = '', disc = 0, testc = 0;
  if (cart.length) { // refresh prices and stock from the server so the customer sees real numbers
    const all = await products();
    if (all) { const before = JSON.stringify(cart); cart = cart.map(i => { const p = all.find(x => x.id == i.id); return p && p.stock > 0 ? { ...i, p: p.price, m: p.mrp || 0, n: p.name + (p.size ? ' ' + p.size : ''), q: Math.min(i.q, p.stock, 10) } : null; }).filter(Boolean); if (JSON.stringify(cart) !== before) { store.set('itr_cart', cart); counts(); toast('We updated your cart with current prices and stock'); } }
  }
  if (!cart.length) { el.innerHTML = '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="/shop">Browse fragrances</a></div>'; return; }
  fb('InitiateCheckout', { content_ids: cart.map(i => String(i.id)), content_type: 'product', num_items: cart.reduce((a, i) => a + i.q, 0), value: sum(cart), currency: 'INR' });
  window.gtag && gtag('event', 'begin_checkout', { currency: 'INR', value: sum(cart), items: cart.map(i => ({ item_id: String(i.id), item_name: i.n, price: i.p, quantity: i.q })) });
  const sa = store.get('itr_addr', {}); if (sa.line && !sa.line1) sa.line1 = sa.line; // an address saved by the old form
  const v = k => esc(sa[k] || '');
  let wal = null, useW = true; // Itraveda Wallet (signed-in customers)
  el.innerHTML = `<div class="co"><form class="box" id="cof" novalidate><h3>Delivery details</h3>
<div class="row2"><label>Full name<input name="name" required autocomplete="name" maxlength="80" value="${v('name')}"></label><label>Mobile number<input name="phone" required inputmode="numeric" autocomplete="tel" maxlength="14" value="${v('phone')}"></label></div>
<label>Email (for order updates)<input name="email" type="email" autocomplete="email" maxlength="120" value="${v('email')}"></label>
<div class="row2"><label>Pin code<input name="pin" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="postal-code" value="${v('pin')}"></label><label>City / town<input name="city" required autocomplete="address-level2" maxlength="60" value="${v('city')}"></label></div>
<p class="fld-hint" id="pinhint">Enter your pin code and we fill the city and state.</p>
<label>State<select name="state" required autocomplete="address-level1"><option value="">Select state</option>${STATES.map(s => `<option${s === sa.state ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
<label>Flat / house no., building, street<input name="line1" required maxlength="150" autocomplete="address-line1" value="${v('line1')}"></label>
<label>Area, landmark (optional)<input name="line2" maxlength="120" autocomplete="address-line2" value="${v('line2')}"></label>
<div id="wbox"></div>
<h3 style="margin-top:18px">Payment</h3>${(C.pay || ['cod']).map((m, i) => `<label class="pay-opt"><input type="radio" name="method" value="${m}"${i === 0 ? ' checked' : ''}>${PAYN[m]}${m !== 'cod' && saveText() ? ` <span class="save">Save ${saveText()}</span>` : ''}</label>`).join('')}
<button class="btn block" id="place" style="margin-top:10px">Place order</button><p class="msg" role="alert"></p>
<p class="ship-note">${token() ? '' : `Want to track orders? <a href="/account?next=/checkout" style="text-decoration:underline">Sign in</a> (optional).`}</p></form>
<aside class="box co-sum"><details id="cosum" open><summary><span>Order summary</span><b id="sumtot"></b></summary><div id="sum"></div><div class="cpn"><input id="cpn" placeholder="Coupon code" autocomplete="off" autocapitalize="characters" aria-label="Coupon code"><button class="btn ghost sm" id="capply" type="button">Apply</button></div>${C.cp ? `<button class="cphint" id="cphint" type="button" data-code="${esc(C.cp.code)}">Tap to use <b>${esc(C.cp.code)}</b> and save ${inr(C.cp.off)}</button>` : ''}<p class="msg" id="cmsg"></p></details></aside></div>`;
  if (window.matchMedia('(max-width:860px)').matches) $('#cosum').open = false; // on a phone the summary starts folded; the total is in the Place order button
  const form = $('#cof'), walletUse = after => !(wal && wal.on && useW) ? 0 : Math.max(0, Math.min(wal.balance, Math.floor(wal.balance * wal.pct / 100), wal.maxOff ? Math.max(0, wal.maxOff - disc) : Infinity, after));
  const totals = () => { const s = sum(getCart()), after = s - disc, w = testc ? 0 : walletUse(after), ship = testc || after >= C.free ? 0 : C.fee, off = testc ? 0 : prepaidOff(after - w, (form.elements.method && form.elements.method.value) || 'cod'); return { s, ship, off, w, total: after - w - off + ship }; };
  const drawSum = () => {
    const c = getCart(); if (!c.length) { checkoutPage(el); return; }
    const t = totals(), sv = saved(c);
    $('#sumtot').textContent = inr(t.total); const pb = $('#place'); if (pb && !pb.disabled) pb.textContent = 'Place order · ' + inr(t.total);
    $('#sum').innerHTML = `<table class="tbl">${c.map(i => `<tr><td>${esc(i.n)} × ${i.q}</td><td class="r">${inr(i.p * i.q)}</td></tr>`).join('')}${sv ? `<tr class="sv"><td>Saved on MRP</td><td class="r">${inr(sv)}</td></tr>` : ''}${disc ? `<tr><td>Coupon ${esc(coupon)}</td><td class="r">−${inr(disc)}</td></tr>` : ''}${t.w ? `<tr><td>Itraveda Wallet</td><td class=\"r\">−${inr(t.w)}</td></tr>` : ''}${t.off ? `<tr><td>Online payment discount</td><td class="r">−${inr(t.off)}</td></tr>` : ''}<tr><td>Shipping</td><td class="r">${t.ship ? inr(t.ship) : 'Free'}</td></tr><tr class="tot"><td>Total</td><td class="r">${inr(t.total)}</td></tr></table><button class="linkb" type="button" data-open="cart">Edit cart</button>`;
  };
  const applyCoupon = async (quiet) => {
    const code = $('#cpn').value.trim(), m = $('#cmsg'); if (!code) { coupon = ''; disc = 0; testc = 0; drawSum(); return; }
    const r = await api('coupon', { code, subtotal: sum(getCart()) });
    const ph = $('#cphint'); if (ph) ph.hidden = !r.error;
    if (r.error) { coupon = ''; disc = 0; testc = 0; if (!quiet) { m.textContent = r.error; m.className = 'msg err'; } } else { coupon = code.toUpperCase(); disc = r.discount; testc = r.test ? 1 : 0; m.textContent = `Coupon applied: you save ${inr(disc)}`; m.className = 'msg ok'; }
    drawSum();
  };
  cartListeners.push(() => { if (!$('#cof')) return; coupon ? applyCoupon(true) : drawSum(); });
  $('#capply').onclick = () => applyCoupon(false); drawSum();
  const hint = $('#cphint'); if (hint) hint.onclick = () => { $('#cpn').value = hint.dataset.code; applyCoupon(false); };
  form.addEventListener('change', e => { if (e.target.name === 'method') drawSum(); });
  // coupon hint for new customers + Itraveda Wallet box
  if (token()) api('wallet').then(w => {
    if (w.error) return; wal = w;
    const wb = $('#wbox');
    if (w.on && w.balance > 0) {
      const nextExp = (w.lots.filter(l => l.exp)[0] || {}).exp;
      wb.innerHTML = `<label class="wallet-use"><input type="checkbox" id="usew" checked><span><b>Use Itraveda Wallet</b> · ${inr(w.balance)} available<small>You can use up to ${w.pct}% of your wallet balance on an order${nextExp ? ` · some credit expires ${esc(nextExp.slice(0, 10))}` : ''}</small></span></label>`;
      $('#usew').onchange = e => { useW = e.target.checked; drawSum(); };
    } else if (w.on && w.frozen) wb.innerHTML = '<p class="fld-hint">Your wallet is paused. Please contact us.</p>';
    if (w.newOffer && !$('#cpn').value) { const h = document.createElement('button'); h.type = 'button'; h.className = 'cphint'; h.innerHTML = `New here? Tap to use <b>${esc(w.newOffer.code)}</b> for ${w.newOffer.pct}% off your first order`; h.onclick = () => { $('#cpn').value = w.newOffer.code; applyCoupon(false); h.hidden = true; }; $('.cpn').after(h); }
    drawSum();
  });
  else { const wb = $('#wbox'); wb.innerHTML = '<p class="fld-hint"><a href="/account?next=/checkout" style="text-decoration:underline">Sign in</a> to use your Itraveda Wallet and the NEW10 coupon.</p>'; }
  // pin code fills city and state
  const pinIn = form.elements.pin, hintEl = $('#pinhint');
  const lookup = async () => {
    const pv = pinIn.value.trim(); if (!/^[1-9]\d{5}$/.test(pv)) { hintEl.textContent = 'Enter your pin code and we fill the city and state.'; hintEl.className = 'fld-hint'; return; }
    const r = await api('pincode?pin=' + pv);
    if (r.status === 404) { hintEl.textContent = 'This pin code was not found. Please check it.'; hintEl.className = 'fld-hint err'; return; }
    if (r.state) { const st = [...form.elements.state.options].find(o => o.value.toLowerCase().replace(/&/g, 'and') === r.state.toLowerCase().replace(/&/g, 'and')); if (st) form.elements.state.value = st.value; if (!form.elements.city.value.trim() || document.activeElement !== form.elements.city) form.elements.city.value = r.city || form.elements.city.value; hintEl.textContent = `✓ ${r.city}, ${r.state}`; hintEl.className = 'fld-hint ok'; }
  };
  pinIn.addEventListener('input', () => { pinIn.value = pinIn.value.replace(/\D/g, '').slice(0, 6); if (pinIn.value.length === 6) lookup(); });
  if (/^\d{6}$/.test(pinIn.value)) lookup();

  form.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), btn = $('#place');
    for (const k of ['name', 'phone', 'pin', 'state', 'line1', 'city']) { const m = checks[k](d[k] || ''); if (m) { form.elements[k].focus(); return say(form, m); } }
    d.phone = fixPhone(d.phone);
    store.set('itr_addr', { name: d.name, phone: d.phone, email: d.email, line1: d.line1, line2: d.line2, city: d.city, pin: d.pin, state: d.state });
    const body = { name: d.name.trim(), phone: d.phone, email: d.email, state: d.state, method: d.method, coupon, wallet: !!(wal && wal.on && useW), utm: utmGet(), line1: d.line1.trim(), line2: (d.line2 || '').trim(), city: d.city.trim(), pin: d.pin.trim(), items: getCart().map(i => ({ id: i.id, q: i.q })) };
    btn.disabled = true; btn.textContent = 'Placing order…'; say(form, '');
    const r = await api('order', body);
    const reset = () => { btn.disabled = false; drawSum(); };
    if (r.error) { say(form, r.error); return reset(); }
    const done = () => { location.href = '/order/' + r.ref; };
    try {
      if (r.oid) {
        await load('https://checkout.razorpay.com/v1/checkout.js');
        new Razorpay({ key: r.key, order_id: r.oid, amount: r.amount, currency: 'INR', name: 'Itraveda', prefill: { name: d.name, contact: d.phone, email: d.email }, theme: { color: '#590007' },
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
${signup && !sent ? `<label>Referral code <small>(optional, you and your friend each get ₹100 in Itraveda Wallet)</small><input name="ref" maxlength="14" autocapitalize="characters" autocomplete="off" value="${esc(store.get('itr_ref', ''))}"></label>` : ''}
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
        else { r = await api('signup', d); if (!r.error) { setToken(r.token, (d.name || d.email).split(' ')[0]); store.set('itr_ref', ''); r.bonus && store.set('itr_welcome', `Welcome! ₹${r.bonus} is in your Itraveda Wallet. Use code NEW10 for 10% off your first order.`); onDone(); setTimeout(showWelcome, 900); return; } }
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
  const [me, orders, wal] = await Promise.all([api('me'), api('my-orders'), api('wallet')]);
  if (me.error) { setToken(''); return authView(el, done); }
  const cls = s => ['paid', 'placed', 'shipped', 'delivered'].includes(s) ? 'ok' : ['cancelled', 'expired'].includes(s) ? 'bad' : '';
  const today = new Date().toISOString().slice(0, 10), opt = (v, t) => `<option value="${v}"${me.gender === v ? ' selected' : ''}>${t}</option>`;
  el.innerHTML = `<div class="box" style="margin-top:0"><p style="margin:0"><b>${esc(me.name || 'Welcome')}</b><br><span class="muted">${esc(me.email)}</span></p><p style="margin:12px 0 0"><button class="btn ghost sm" id="lo">Sign out</button>${me.role === 'admin' ? ' <a class="btn sm" href="/admin.html">Admin panel</a>' : ''}</p></div>
${wal && !wal.error && wal.on !== undefined ? `<h2 style="margin-top:28px">Itraveda Wallet</h2><div class="wallet-card"><small>Available balance</small><div class="bal">${inr(wal.balance)}</div><small>Pays up to ${wal.pct}% of an order (coupon + wallet together up to ${inr(wal.maxOff)} off).</small>${wal.frozen ? '<p class="exp">Your wallet is paused. Please contact us.</p>' : ''}${wal.lots.filter(l => l.exp).slice(0, 3).map(l => `<p class="exp">${inr(l.left)} expires on ${esc(l.exp.slice(0, 10))}</p>`).join('')}</div>
${wal.tx.length ? `<details class="faq" style="margin-top:10px"><summary>Wallet history</summary>${wal.tx.map(t => `<p style="display:flex;justify-content:space-between;gap:10px;margin:6px 0"><span>${esc(t.note || t.kind)}<br><small class="muted">${esc(t.created.slice(0, 10))}</small></span><b style="color:${t.delta > 0 ? 'var(--ok)' : 'inherit'}">${t.delta > 0 ? '+' : '−'}${inr(Math.abs(t.delta))}</b></p>`).join('')}</details>` : ''}
${wal.refOn ? `<h2 style="margin-top:28px">Refer a friend</h2><div class="box" style="margin-top:12px"><p style="margin-top:0">Share your code. When a friend signs up with it, <b>you and your friend each get ${inr(wal.refBonus)}</b> in Itraveda Wallet.</p><div class="refbox"><code id="rc">${esc(wal.refCode)}</code><button class="btn ghost sm" type="button" id="rcopy">Copy</button><a class="btn sm" target="_blank" rel="noopener" href="${walletShare(wal.refCode, wal.refBonus)}">Share on WhatsApp</a></div><p class="fine">Friends joined with your code: ${wal.friends} of ${wal.refCap} rewards.</p></div>` : ''}` : ''}
<h2 style="margin-top:28px">My orders</h2>${Array.isArray(orders) && orders.length ? orders.map(o => `<div class="ord"><div><b>${esc(o.no)}</b> <span class="pill ${cls(o.status)}">${esc(o.status)}</span><br><small class="muted">${esc(o.created)} UTC · ${JSON.parse(o.items).map(i => esc(i.n) + ' × ' + i.q).join(', ')}${o.track ? ' · ' + (o.carrierName ? esc(o.carrierName) + ' · ' : '') + 'Tracking: ' + (o.link ? `<a href="${esc(o.link)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(o.track)}</a>` : esc(o.track)) : ''}</small></div><div class="r"><b>${inr(o.total)}</b><br><a href="/order/${esc(o.ref)}" style="text-decoration:underline">View</a> · <a href="/invoice/${esc(o.ref)}" style="text-decoration:underline">Invoice</a></div></div>`).join('') : '<p class="muted">No orders yet.</p>'}
<h2 style="margin-top:28px">My details</h2>
<div class="box" style="margin-top:12px"><form id="pf" novalidate><label>Full name<input name="name" maxlength="60" required value="${esc(me.name || '')}"></label>
<div class="row2"><label>Gender<select name="gender" required><option value="">Select</option>${opt('male', 'Male')}${opt('female', 'Female')}${opt('other', 'Other')}</select></label><label>Date of birth<input name="dob" type="date" required max="${today}" min="1900-01-01" value="${esc(me.dob || '')}"></label></div>
<label>Email<input value="${esc(me.email)}" disabled></label><button class="btn">Save details</button><p class="msg" role="alert"></p></form></div>
<h2 style="margin-top:28px">Change password</h2>
<div class="box" style="margin-top:12px"><form id="wf" novalidate><label>Current password<input name="current" type="password" autocomplete="current-password" required></label>
<label>New password<input name="password" type="password" autocomplete="new-password" required><small>At least 8 characters, with a letter and a number. You will stay signed in here and be signed out on other devices.</small></label><button class="btn">Update password</button><p class="msg" role="alert"></p></form></div>`;
  const rcb = $('#rcopy'); if (rcb) rcb.onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('#rc').textContent); toast('Referral code copied'); };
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
function showWelcome() { try { const w = store.get('itr_welcome', ''); if (w) { store.set('itr_welcome', ''); toast(w); } } catch { /* ignore */ } }
setTimeout(showWelcome, 600);
const trk = $('[data-track]');
if (trk) api('track?ref=' + encodeURIComponent(trk.dataset.track)).then(r => { // live courier scans (when Shiprocket is connected)
  if (r.error || !r.activities || !r.activities.length) return;
  $('.scans', trk).innerHTML = (r.shipStatus ? `<p><b>${esc(r.shipStatus)}</b>${r.etd ? ` · expected ${esc(String(r.etd).slice(0, 10))}` : ''}</p>` : '') + r.activities.map(a => `<div class="sc"><span>${esc(a.activity || '')}<small>${esc(a.location || '')} · ${esc(a.date || '')}</small></span></div>`).join('');
});
document.addEventListener('click', e => { const t = e.target.closest('[data-gthumb]'); if (!t) return; const m = $('#gmain'); if (m) { if (t.dataset.gmd) m.srcset = t.dataset.gmd + ' 800w, ' + t.dataset.gthumb + ' 1200w'; else m.removeAttribute('srcset'); m.src = t.dataset.gthumb; } $$('.pdp-thumbs .th').forEach(x => x.classList.toggle('on', x === t)); });
const who = $('.who'); if (who && token()) { try { who.textContent = localStorage.getItem('itr_name') || ''; who.hidden = !who.textContent; } catch { /* ignore */ } }
if ($('#checkout')) checkoutPage($('#checkout'));
if ($('#account')) accountPage($('#account'));
if ($('#wishlist')) wishPage($('#wishlist'));
if ($('[data-order-done]')) { store.set('itr_cart', []); counts(); }

if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -40px' }); $$('.reveal').forEach(n => io.observe(n)); }
else $$('.reveal').forEach(n => n.classList.add('in'));

if (C.wa) { const w = document.createElement('a'); w.className = 'wa'; w.target = '_blank'; w.rel = 'noopener'; w.href = 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent('Hello Itraveda, I would like to know more about your attars.'); w.textContent = 'Chat on WhatsApp'; document.body.append(w); }
const later = fn => { let d = 0; const go = () => { if (d) return; d = 1; fn(); }; ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, go, { once: true, passive: true })); setTimeout(go, 2500); };
if (C.ga) { window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', C.ga); later(() => load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga)).catch(() => {})); }
if (C.px) { const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; later(() => load('https://connect.facebook.net/en_US/fbevents.js').catch(() => {})); fbq('init', C.px); fbq('track', 'PageView'); }

/* ---------- ad events: ViewContent (product page), Purchase (order page); InitiateCheckout is in checkoutPage ---------- */
const vc = $('[data-vc]');
if (vc) { const d = vc.dataset; fb('ViewContent', { content_ids: [d.id], content_name: d.n, content_type: 'product', content_category: d.cat, value: +d.p, currency: 'INR' }); window.gtag && gtag('event', 'view_item', { currency: 'INR', value: +d.p, items: [{ item_id: d.id, item_name: d.n, price: +d.p }] }); }
const od = $('[data-order-done]');
if (od && od.dataset.new === '1') { // a just-placed order, counted once per browser
  const seen = store.get('itr_pur', []), d = od.dataset;
  if (!seen.includes(d.ref)) { store.set('itr_pur', [...seen, d.ref].slice(-20)); fb('Purchase', { value: +d.total, currency: 'INR', content_ids: d.ids.split(','), content_type: 'product', num_items: +d.n }); window.gtag && gtag('event', 'purchase', { transaction_id: d.ref, currency: 'INR', value: +d.total }); }
}
const sb = $('[data-sbar]'), buyEl = $('.pdp-info .buy');
if (sb && buyEl) { // the bar slides in once the main Add to cart button has scrolled out of view
  if ('IntersectionObserver' in window) { sb.hidden = false; new IntersectionObserver(es => es.forEach(x => sb.classList.toggle('on', !x.isIntersecting && x.boundingClientRect.top < 0)), { threshold: 0 }).observe(buyEl); }
  else sb.hidden = false, sb.classList.add('on');
}
const pp = $('[data-prepaid]'); if (pp && online() && saveText()) { $('span', pp).textContent = 'Pay online (UPI / card) and save ' + saveText(); pp.hidden = false; }
/* ---------- product page extras: delivery date by pin code, share, back-in-stock alert, recently viewed ---------- */
(() => {
  const addDays = (d, n) => { const r = new Date(d); let k = 0; while (k < n) { r.setDate(r.getDate() + 1); if (r.getDay() !== 0) k++; } return r; }; // Sundays do not count as working days
  const fmtD = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const dchk = $('#dcheck');
  if (dchk) {
    const inp = $('#dpin'), res = $('#dres'), show = (t, c) => { res.textContent = t; res.className = 'fld-hint' + (c ? ' ' + c : ''); };
    const go = async () => {
      const pv = inp.value.trim();
      if (!/^[1-9]\d{5}$/.test(pv)) return show('Enter a valid 6-digit pin code', 'err');
      show('Checking…');
      const r = await api('pincode?pin=' + pv);
      if (r.status === 404) return show('This pin code was not found. Please check it.', 'err');
      if (r.error) return show(r.error, 'err');
      const [p, t] = C.dl || [[1, 2], [3, 7]], now = new Date(), a = addDays(now, p[0] + t[0]), b = addDays(now, p[1] + t[1]);
      store.set('itr_pin', pv);
      show(`✓ ${r.city ? r.city + ', ' + r.state + ': ' : ''}expected delivery ${fmtD(a)} to ${fmtD(b)} · Cash on Delivery available`, 'ok');
    };
    dchk.onclick = go;
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    const sp = store.get('itr_pin', '') || (store.get('itr_addr', {}) || {}).pin || '';
    if (/^[1-9]\d{5}$/.test(sp)) { inp.value = sp; go(); }
  }
  document.addEventListener('click', async e => {
    const s = e.target.closest('[data-share]'); if (!s) return; e.preventDefault();
    const d = { title: s.dataset.t || document.title, url: s.dataset.share || location.href };
    try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); toast('Link copied'); } } catch { /* cancelled */ }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-notify]')) return; e.preventDefault();
    const b = $('button', f); b.disabled = true;
    const r = await api('notify-stock', { email: f.email.value, product_id: f.dataset.pid }); b.disabled = false;
    if (r.error) return say(f, r.error);
    r.instock ? say(f, 'Good news: it is available again. Please refresh the page.', 1) : (say(f, 'Done. We will email you once, when it is back in stock.', 1), f.reset());
  });
  const rc = $('[data-recent]');
  if (rc) {
    const cur = +rc.dataset.recent, before = store.get('itr_recent', []).filter(i => i !== cur);
    store.set('itr_recent', [cur, ...before].slice(0, 12));
    if (before.length) products().then(all => {
      all = all || []; const me = all.find(p => p.id === cur), seen = new Set([me && me.grp ? me.grp : 'id' + cur]), out = [];
      for (const id of before) { const p = all.find(x => x.id === id); if (!p) continue; const k = p.grp || 'id' + p.id; if (seen.has(k)) continue; seen.add(k); out.push(p); if (out.length === 4) break; }
      if (!out.length) return;
      $('#recentgrid').innerHTML = out.map(p => `<article class="card"><a class="media" href="/product/${esc(p.slug)}" aria-label="${esc(p.name)}">${p.img ? `<img src="${esc(pimg(p.img, 'sm'))}" alt="${esc(p.name)}" width="400" height="400" loading="lazy" decoding="async">` : `<span style="font:600 64px Georgia;color:#590007">${esc((p.name || '?')[0])}</span>`}</a><div class="body"><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}</a></h3><div class="foot"><span class="pr"><b class="price">${inr(p.price)}</b>${p.mrp > p.price ? ` <s class="mrp">${inr(p.mrp)}</s>` : ''}</span></div></div></article>`).join('');
      rc.hidden = false;
    });
  }
})();
})();

/* ---------- prefetch a page when the pointer or finger lands on its link, so the next page opens at once ---------- */
(() => {
  const c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  const seen = new Set(), pf = e => {
    const a = e.target.closest && e.target.closest('a[href^="/product/"],a[href^="/collection/"],a[href="/shop"]');
    if (!a || seen.has(a.href) || seen.size > 24) return; seen.add(a.href);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; l.as = 'document'; document.head.append(l);
  };
  document.addEventListener('mouseover', pf, { passive: true }); document.addEventListener('touchstart', pf, { passive: true });
})();


/* ---------- product page: Spin turns the bottle. The flat label is wrapped round the bottle on a canvas (glass-wrap). ---------- */
{
  const $ = (s, r = document) => r.querySelector(s);
  const f = $('.pdp-flip'), cv = f && $('.wrapc', f), bt = f && $('.wbtn', f);
  if (cv && bt) {
    const calm = document.documentElement.classList.contains('calm'), A = 75 * Math.PI / 180, [cx, R, y0, y1] = cv.dataset.g.split(',').map(Number), H = y1 - y0;
    let cut, lab, g, rot = 0, v = 0, raf = 0, drag = null, lastX = 0, lastT = 0, ready = 0;
    const draw = () => window.itrBottleDraw(g, cut, lab, cv, cx, R, y0, H, rot, A);
    const tick = () => {
      raf = 0; if (!drag) { rot += v; v += ((calm ? 0 : .006) - v) * .04; if (Math.abs(v - (calm ? 0 : .006)) < 1e-4 && calm) v = 0; }
      draw(); if (!calm || drag || Math.abs(v) > 1e-4) raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const load = () => new Promise(ok => {
      cut = new Image(); lab = new Image(); let n = 0; const d = () => { if (++n === 2) { cv.width = cut.naturalWidth; cv.height = cut.naturalHeight; g = cv.getContext('2d'); ok(); } };
      cut.onload = lab.onload = d; cut.onerror = lab.onerror = () => ok(1); cut.src = cv.dataset.cut; lab.src = cv.dataset.label;
    });
    const show = async on => {
      if (on && !ready) { bt.disabled = true; const bad = await load(); bt.disabled = false; if (bad) return; ready = 1; }
      if (on && f.classList.contains('on')) { f.classList.remove('on'); const fb = $('.fbtn', f); fb.setAttribute('aria-expanded', 'false'); }
      f.classList.toggle('spin', on); cv.hidden = !on; bt.setAttribute('aria-pressed', on); bt.setAttribute('aria-label', on ? 'Show photo' : 'Turn the bottle');
      const lb = $('span', bt), ic = $('svg', bt); lb.hidden = !on; ic.style.display = on ? 'none' : '';
      if (on) { v = calm ? 0 : .05; start(); } else { cancelAnimationFrame(raf); raf = 0; }
    };
    bt.addEventListener('click', () => show(!f.classList.contains('spin')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && f.classList.contains('spin')) { show(false); bt.focus(); } });
    document.addEventListener('click', e => { if (e.target.closest('[data-gthumb]') && f.classList.contains('spin')) show(false); });
    cv.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); drag = e.pointerId; lastX = e.clientX; lastT = e.timeStamp; v = 0; cv.classList.add('dg'); try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ } start(); });
    cv.addEventListener('pointermove', e => { if (drag !== e.pointerId) return; e.stopPropagation(); const dt = Math.max(1, e.timeStamp - lastT), dx = e.clientX - lastX, k = 2.6 / cv.getBoundingClientRect().width; rot -= dx * k; v = -dx * k * 16 / dt; lastX = e.clientX; lastT = e.timeStamp; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, e => { if (drag !== e.pointerId) return; drag = null; cv.classList.remove('dg'); v = Math.max(-.12, Math.min(.12, v)); start(); }));
  }
}

/* ---------- home: hero 3D coverflow (v13 slide + depth) with the v14 card look ---------- */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hs = $('[data-hc]'), stage = hs && $('.hc-stage', hs), track = hs && $('.hc-track', hs), cards = track ? $$('.hc-card', track) : [], dots = hs ? $$('.h3d-dot', hs) : [];
  if (!hs || cards.length < 2) return;
  const n = cards.length, calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cur = 0, timer = 0, paused = false, seen = true, sx = 0, lx = 0, lt = 0, vx = 0, down = false, moved = false;
  const wrap = o => ((o + n / 2) % n + n) % n - n / 2;
  const stepPx = () => { const c = cards[0]; return Math.max(80, (c ? c.offsetWidth : 300) * .64); };
  // frac = how far the finger has dragged, in card steps; the cards follow the finger live
  const render = (frac = 0) => {
    cards.forEach((c, i) => { const o = wrap(i - cur + frac), a = Math.abs(o); c.style.setProperty('--o', o.toFixed(3)); c.style.setProperty('--ao', Math.min(a, 3).toFixed(3)); c.classList.toggle('on', a < .5); c.classList.toggle('far', a > 1.6); c.tabIndex = a < .5 ? 0 : -1; c.setAttribute('aria-hidden', a > 1.6 ? 'true' : 'false'); c.draggable = false; });
    dots.forEach((d, k) => { d.classList.toggle('on', k === cur); d.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
  };
  const go = i => { cur = ((i % n) + n) % n; render(); };
  render();
  $$('.h3d-nav', hs).forEach(b => { b.hidden = false; b.addEventListener('click', () => go(cur + +b.dataset.d)); });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  hs.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  // swipe or drag: the cards move with the finger; let go and it settles on the nearest card (a quick flick is enough)
  stage.addEventListener('pointerdown', e => { if (e.button) return; down = true; moved = false; sx = lx = e.clientX; lt = e.timeStamp; vx = 0; });
  addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 5) { moved = true; hs.classList.add('dg'); }
    if (!moved) return;
    const dt = Math.max(1, e.timeStamp - lt); vx = .8 * vx + .2 * ((e.clientX - lx) / dt); lx = e.clientX; lt = e.timeStamp;
    render(Math.max(-1.4, Math.min(1.4, dx / (stepPx() * .75))));
  }, { passive: true });
  const release = e => {
    if (!down) return; down = false; if (!moved) return;
    hs.classList.remove('dg'); const dx = e.clientX - sx, fast = Math.abs(vx) > .18 && Math.abs(dx) > 10;
    if (e.type === 'pointerup' && (Math.abs(dx) > stepPx() * .09 || fast)) go(cur + (dx < 0 ? 1 : -1)); else render();
    setTimeout(() => { moved = false; }, 0);
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  track.addEventListener('click', e => {
    if (moved) { e.preventDefault(); return; }
    const c = e.target.closest('.hc-card'); if (c && !c.classList.contains('on')) { e.preventDefault(); go(cards.indexOf(c)); }
  }, true);
  // small 3D tilt + light shine that follow the mouse (desktop only)
  if (!calm) {
    stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || down) return; const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, s = track.style; s.setProperty('--ty', ((x - .5) * 10).toFixed(1) + 'deg'); s.setProperty('--tx', ((.5 - y) * 6).toFixed(1) + 'deg'); s.setProperty('--sx', (x * 100).toFixed(0) + '%'); s.setProperty('--sy', (y * 100).toFixed(0) + '%'); }, { passive: true });
    stage.addEventListener('pointerleave', () => { ['--tx', '--ty', '--sx', '--sy'].forEach(p => track.style.removeProperty(p)); });
  }
  const start = () => { clearInterval(timer); if (!calm) timer = setInterval(() => { if (!paused && !down && seen && !document.hidden) go(cur + 1); }, 4800); };
  ['mouseenter', 'focusin', 'touchstart'].forEach(ev => hs.addEventListener(ev, () => { paused = true; }, { passive: true }));
  ['mouseleave', 'focusout'].forEach(ev => hs.addEventListener(ev, () => { paused = false; }));
  hs.addEventListener('touchend', () => { setTimeout(() => { paused = false; }, 6000); }, { passive: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(hs);
  start();
})();

/* ---------- home: hero 3D card: slider (arrows, dots, swipe, autoplay) + pointer tilt ---------- */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const w = $('[data-h3d]'), t = w && $('[data-tilt]', w), card = t && $('.h3d-card', t);
  if (!card) return;
  const faces = $$('.h3d-face', card), dots = $$('.h3d-dot', w), n = faces.length, hero = w.closest('.hero') || w;
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cur = 0, paused = false, seen = true, sx = 0, down = false, moved = false;
  const go = i => {
    cur = ((i % n) + n) % n;
    faces.forEach((f, k) => { const on = k === cur; f.classList.toggle('on', on); if (on) f.removeAttribute('aria-hidden'); else f.setAttribute('aria-hidden', 'true'); f.tabIndex = on ? 0 : -1; });
    dots.forEach((d, k) => { d.classList.toggle('on', k === cur); d.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
  };
  if (n > 1) {
    $$('.h3d-nav', w).forEach(b => { b.hidden = false; b.addEventListener('click', () => go(cur + +b.dataset.d)); });
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    w.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1); });
    card.addEventListener('pointerdown', e => { if (e.button) return; down = true; moved = false; sx = e.clientX; });
    addEventListener('pointerup', e => { if (!down) return; down = false; const dx = e.clientX - sx; if (Math.abs(dx) > 40) { moved = true; go(cur + (dx < 0 ? 1 : -1)); setTimeout(() => { moved = false; }, 0); } });
    addEventListener('pointercancel', () => { down = false; });
    card.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
    ['mouseenter', 'focusin', 'touchstart'].forEach(ev => w.addEventListener(ev, () => { paused = true; }, { passive: true }));
    ['mouseleave', 'focusout'].forEach(ev => w.addEventListener(ev, () => { paused = false; }));
    w.addEventListener('touchend', () => { setTimeout(() => { paused = false; }, 6000); }, { passive: true });
    if (!calm) setInterval(() => { if (!paused && !down && seen && !document.hidden) go(cur + 1); }, 5200);
  }
  // animation only runs while the hero is on screen
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; t.classList.toggle('off', !seen); }).observe(w);
  if (calm) return;
  let raf = 0, tx = 0, ty = 0;
  const apply = () => { raf = 0; const s = card.style; s.setProperty('--rx', (6 - ty * 16).toFixed(1) + 'deg'); s.setProperty('--ry', (-14 + tx * 26).toFixed(1) + 'deg'); s.setProperty('--sx', (50 + tx * 70).toFixed(0) + '%'); s.setProperty('--sy', (30 + ty * 70).toFixed(0) + '%'); };
  const rest = () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(apply); };
  hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = t.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 1.1))); ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height * 1.1))); if (!raf) raf = requestAnimationFrame(apply); }, { passive: true });
  hero.addEventListener('pointerleave', rest);
})();

/* ---------- product page: whole-bottle turn (v44) + photo swipe ---------- */
(() => {
  // Turns the WHOLE bottle (cap, glass, label), not only the label: every row of the cut-out photo is treated as a slice of a cylinder and re-sampled for the new angle; the flat label is then wrapped on top.
  const TP = Math.PI * 2, A2 = 88 * Math.PI / 180, SP = Math.sin(66 * Math.PI / 180); // the middle of the photo is wrapped round the bottle (no stretched edges)
  window.itrBottleDraw = (g, cut, lab, cv, cx, R, y0, H, rot, A) => {
    let m = cv._m;
    if (!m) {
      const w = cv.width, h = cv.height, oc = document.createElement('canvas'); oc.width = w; oc.height = h;
      const o = oc.getContext('2d', { willReadFrequently: true }); o.drawImage(cut, 0, 0);
      const src = o.getImageData(0, 0, w, h), s = src.data, xl = new Int16Array(h).fill(-1), xr = new Int16Array(h), t0 = new Float32Array(w * h);
      let rmax = 0;
      for (let y = 0; y < h; y++) {
        let a = -1, b = -1; for (let x = 0; x < w; x++) if (s[(y * w + x) * 4 + 3] > 24) { if (a < 0) a = x; b = x; }
        if (a < 0 || b - a < 3) continue;
        xl[y] = a; xr[y] = b; const cr = (a + b + 1) / 2, rr = (b - a + 1) / 2; rmax = Math.max(rmax, rr);
        for (let x = a; x <= b; x++) t0[y * w + x] = Math.asin(Math.max(-1, Math.min(1, (x + .5 - cr) / rr)));
      }
      const out = g.createImageData(w, h);
      m = cv._m = { w, h, s, xl, xr, t0, out, rmax: rmax || R };
    }
    const { w, h, s, xl, xr, t0, out } = m, d = out.data; d.fill(0);
    for (let y = 0; y < h; y++) {
      const a = xl[y]; if (a < 0) continue;
      const b = xr[y], cr = (a + b + 1) / 2, rr = (b - a + 1) / 2, row = y * w;
      for (let x = a; x <= b; x++) {
        let ph = t0[row + x] + rot; ph -= TP * Math.floor((ph + Math.PI) / TP); let ag = ph > A2 ? ph - Math.PI : ph < -A2 ? ph + Math.PI : ph; if (ag > A2) ag = A2; else if (ag < -A2) ag = -A2; const f = cr + rr * SP * (ag / A2) - .5; let i0 = Math.floor(f); const k = f - i0; let i1 = i0 + 1;
        if (i0 < a) i0 = a; if (i1 > b) i1 = b; if (i0 > b) i0 = b;
        const p = (row + i0) * 4, q = (row + i1) * 4, o = (row + x) * 4, k1 = 1 - k;
        d[o] = s[p] * k1 + s[q] * k; d[o + 1] = s[p + 1] * k1 + s[q + 1] * k; d[o + 2] = s[p + 2] * k1 + s[q + 2] * k; d[o + 3] = s[p + 3] * k1 + s[q + 3] * k;
      }
    }
    g.clearRect(0, 0, w, h); g.putImageData(out, 0, 0);
    // the flat label, wrapped round the body (same label again on the far side, with a narrow gap)
    A = 88 * Math.PI / 180; // the label spans (almost) half the bottle on each side, so the front and the far-side copy meet without a gap
    const lw = lab.width, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(w, Math.ceil(cx + R));
    for (let x = x0; x < x1; x++) {
      const u = (x + .5 - cx) / R; if (u <= -1 || u >= 1) continue;
      let t = Math.asin(u) + rot; t = Math.atan2(Math.sin(t), Math.cos(t));
      const q = Math.abs(t) <= A ? t : (t > 0 ? t - Math.PI : t + Math.PI);
      g.drawImage(lab, Math.max(0, Math.min(lw - 1.2, (q + A) / (2 * A) * lw)), 0, 1.2, lab.height, x, y0, 1, H);
    }
    // glass shading over the whole bottle: dark rim on both sides, a fixed soft highlight
    const rm = Math.max(R, m.rmax), sh = g.createLinearGradient(cx - rm, 0, cx + rm, 0);
    sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(.14, 'rgba(0,0,0,.07)'); sh.addColorStop(.3, 'rgba(255,255,255,.22)'); sh.addColorStop(.4, 'rgba(255,255,255,0)'); sh.addColorStop(.82, 'rgba(0,0,0,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, w, h); g.restore();
  };

  // Product photos: swipe or drag left = next photo, right = previous; arrows on the photo for mouse users.
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const f = $('.pdp-flip'), face = f && $('.ff', f), media = face && $('.pdp-media', face), ths = $$('.pdp-thumbs .th');
  if (!f || !media || ths.length < 2) return;
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cur = () => Math.max(0, ths.findIndex(t => t.classList.contains('on')));
  const go = dir => {
    if (f.classList.contains('spin') || f.classList.contains('on')) return;
    const t = ths[(cur() + dir + ths.length) % ths.length], bar = t.parentElement; t.click();
    if (bar && bar.scrollTo) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    const m = $('#gmain'); if (m && m.animate && !calm) m.animate([{ transform: `translateX(${dir * 46}px)`, opacity: .25 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
  };
  [['prev', -1, '&#8249;', 'Previous photo'], ['next', 1, '&#8250;', 'Next photo']].forEach(([c, d, ch, al]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gnav ' + c; b.innerHTML = ch; b.setAttribute('aria-label', al); b.addEventListener('click', e => { e.stopPropagation(); go(d); }); b.addEventListener('pointerdown', e => e.stopPropagation()); media.appendChild(b); });
  let sx = 0, sy = 0, id = null;
  face.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,canvas')) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; });
  const fin = e => { if (id !== e.pointerId) return; id = null; if (e.type !== 'pointerup') return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => face.addEventListener(n, fin));
  face.addEventListener('dragstart', e => e.preventDefault());
  face.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
})();

/* flip-card language button (EN / हिं): switches every card; remembered on this device */
{ const root = document.documentElement; try { if (localStorage.getItem('bl') === 'hi') root.dataset.bl = 'hi'; } catch { /* private mode */ }
  document.addEventListener('click', e => { if (!e.target.closest('.bk-lg')) return; const hi = root.dataset.bl !== 'hi'; if (hi) root.dataset.bl = 'hi'; else delete root.dataset.bl; try { localStorage.setItem('bl', hi ? 'hi' : 'en'); } catch { /* ignore */ } }); }
/* ---------- photo viewer: tap a product photo to see it bigger (swipe/arrows for the next one, tap to zoom, Esc closes) ---------- */
(() => {
  const q = (s, r = document) => r.querySelector(s);
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const big = u => String(u || '').replace(/-(?:th|xs|sm|md)(\.(?:webp|jpg))(\?.*)?$/, '$1$2');
  let box, img, cnt, nav, list = [], i = 0, zoom = false, back = null, p0 = null;
  const setZoom = (on, e) => {
    zoom = on; img.classList.toggle('z', on);
    if (on && e) { const r = img.getBoundingClientRect(); img.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); img.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }
  };
  const show = () => {
    setZoom(false); img.src = list[i];
    cnt.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : '';
    nav.forEach(b => { b.hidden = list.length < 2; });
    [i + 1, i - 1].forEach(k => { const u = list[(k + list.length) % list.length]; if (u && list.length > 1) new Image().src = u; }); // next/previous ready in advance
  };
  const go = d => { if (list.length > 1) { i = (i + d + list.length) % list.length; show(); } };
  const close = () => {
    if (!box || box.hidden) return; box.classList.remove('in'); document.documentElement.classList.remove('lbx-on');
    setTimeout(() => { box.hidden = true; img.removeAttribute('src'); }, calm ? 0 : 200);
    if (back && back.focus) back.focus({ preventScroll: true });
  };
  const build = () => {
    box = document.createElement('div'); box.className = 'lbx'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<button type="button" class="lbx-x" aria-label="Close">&times;</button><button type="button" class="lbx-n prev" aria-label="Previous photo">&#8249;</button><figure class="lbx-f"><img alt="" decoding="async" draggable="false"></figure><button type="button" class="lbx-n next" aria-label="Next photo">&#8250;</button><p class="lbx-c" aria-live="polite"></p>';
    document.body.appendChild(box);
    img = q('img', box); cnt = q('.lbx-c', box); nav = [q('.prev', box), q('.next', box)];
    q('.lbx-x', box).addEventListener('click', close);
    nav[0].addEventListener('click', () => go(-1)); nav[1].addEventListener('click', () => go(1));
    box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; p0 = { x: e.clientX, y: e.clientY }; });
    box.addEventListener('pointermove', e => { if (zoom && (e.pointerType === 'mouse' || p0)) setZoom(true, e); });
    box.addEventListener('pointerup', e => {
      if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
      if (!zoom && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) return go(dx < 0 ? 1 : -1); // swipe = next / previous
      if (!zoom && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) return close(); // swipe down closes
      if (Math.hypot(dx, dy) > 10) return;
      if (e.target === img) setZoom(!zoom, e); else close(); // tap photo = zoom in/out, tap outside = close
    });
    box.addEventListener('pointercancel', () => { p0 = null; });
    document.addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab') { const f = [...box.querySelectorAll('button:not([hidden])')], a = f.indexOf(document.activeElement); e.preventDefault(); f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
  };
  window.ITR_LBX = (urls, k = 0, alt = '') => {
    if (!box) build(); list = urls.filter(Boolean).map(big); if (!list.length) return; i = Math.min(Math.max(0, k), list.length - 1);
    back = document.activeElement; img.alt = alt; box.hidden = false; document.documentElement.classList.add('lbx-on'); show();
    requestAnimationFrame(() => box.classList.add('in')); q('.lbx-x', box).focus({ preventScroll: true });
  };
})();
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const open = m => {
    const f = m.closest('.pdp-flip'); if (f && (f.classList.contains('on') || f.classList.contains('spin'))) return;
    if (m.id === 'gmain') { const ths = $$('.pdp-thumbs .th'); if (ths.length) return window.ITR_LBX(ths.map(t => t.dataset.gthumb), Math.max(0, ths.findIndex(t => t.classList.contains('on'))), m.alt); }
    window.ITR_LBX([m.dataset.zoom || m.currentSrc || m.src], 0, m.alt);
  };
  // a tap (not a drag or swipe) on the photo opens the viewer; drag-to-tilt and swipe-for-next keep working
  let d = null;
  document.addEventListener('pointerdown', e => { const m = !e.button && e.target.closest('#gmain,img[data-zoom]'); d = m ? { m, x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, true);
  document.addEventListener('pointerup', e => { if (!d) return; const { m, x, y, t } = d; d = null; if (Math.hypot(e.clientX - x, e.clientY - y) < 8 && e.timeStamp - t < 600) open(m); }, true);
  const g = document.getElementById('gmain');
  if (g) { g.tabIndex = 0; g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Open photo bigger: ' + (g.alt || 'product photo')); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g); } }); }
})();
