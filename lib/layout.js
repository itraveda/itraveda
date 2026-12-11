// Server-rendered page shell used by every storefront page.
import { esc, inr, pimg, ASSET_V, lookVars } from './util.js';
import { SITE, CATS, biz, siteOrigin, nounOf, pctOff, range, vLabel } from './site.js';
import { getSettings, SOCIALS, safeUrl } from './settings.js';

const VER = ASSET_V; // bump to bust the browser cache for style.css / app.js

const svg = (inner, size = 20, extra = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" ${extra} aria-hidden="true">${inner}</svg>`;
export const ICON = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>'),
  heart: svg('<path d="M12 20.5s-8-4.8-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.8-8 10.6-8 10.6Z"/>'),
  bag: svg('<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 22),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 22),
  star: svg('<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8L12 3Z"/>', 16, 'fill="currentColor"'),
  truck: svg('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>', 26),
  shield: svg('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>', 26),
  cash: svg('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>', 26),
  drop: svg('<path d="M12 3s6 6.3 6 10.5a6 6 0 0 1-12 0C6 9.3 12 3 12 3Z"/>', 26),
  chat: svg('<path d="M4 5h16v11H9l-5 4V5Z"/>', 26),
  flip: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>', 18)
};

// Elegant placeholder, used until a product photo is uploaded. `kind` picks the shape: attar bottle, perfume bottle or a jar for everything else.
const PAL = [['#590007', '#7a1620'], ['#7a3b12', '#e9b44c'], ['#24432f', '#a7c080'], ['#3b2a5c', '#c9a7e8'], ['#1c1f2a', '#7a1620'], ['#7a1620', '#f0b6a0']];
export function bottle(name, cls = '', kind = 'attar') {
  const h = [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), [a, b] = PAL[Math.abs(h) % PAL.length], id = 'g' + Math.abs(h);
  const label = esc(String(name).toUpperCase().slice(0, 11));
  const shape = kind === 'perfume'
    ? `<rect x="42" y="6" width="36" height="28" rx="5" fill="#7a1620"/><rect x="53" y="34" width="14" height="9" fill="#e8d2b5"/><rect x="24" y="43" width="72" height="96" rx="9" fill="url(#${id})"/><rect x="24" y="43" width="72" height="96" rx="9" fill="none" stroke="#e8d2b5" stroke-opacity=".7" stroke-width="2"/><rect x="32" y="52" width="8" height="78" rx="4" fill="#fff" opacity=".2"/>`
    : kind === 'product'
      ? `<rect x="30" y="24" width="60" height="20" rx="6" fill="#7a1620"/><rect x="24" y="44" width="72" height="94" rx="16" fill="url(#${id})"/><rect x="24" y="44" width="72" height="94" rx="16" fill="none" stroke="#e8d2b5" stroke-opacity=".7" stroke-width="2"/><rect x="32" y="54" width="8" height="74" rx="4" fill="#fff" opacity=".2"/>`
      : `<rect x="46" y="6" width="28" height="22" rx="4" fill="#7a1620"/><rect x="52" y="28" width="16" height="12" fill="#e8d2b5"/><rect x="22" y="40" width="76" height="98" rx="16" fill="url(#${id})"/><rect x="22" y="40" width="76" height="98" rx="16" fill="none" stroke="#e8d2b5" stroke-opacity=".7" stroke-width="2"/><rect x="31" y="50" width="9" height="78" rx="4.5" fill="#fff" opacity=".2"/>`;
  return `<svg class="bottle ${cls}" viewBox="0 0 120 150" role="img" aria-label="${esc(name)} ${kind === 'product' ? 'product' : kind}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${shape}<rect x="40" y="76" width="42" height="36" rx="3" fill="#fffaf2" opacity=".93"/><text x="61" y="90" text-anchor="middle" font-size="5.5" letter-spacing="1.4" fill="#590007" font-family="Georgia,serif">ITRAVEDA</text><text x="61" y="102" text-anchor="middle" font-size="6.5" fill="#2b2118" font-family="Georgia,serif">${label}</text></svg>`;
}

export const stars = n => `<span class="stars" role="img" aria-label="${Number(n).toFixed(1)} out of 5 stars">${Array.from({ length: 5 }, (_, i) => `<i class="${i < Math.round(n) ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`;

// "3 ml|6 ml|12 ml" -> "3 · 6 · 12 ml"
export const sizeLine = list => {
  const a = String(list || '').split('|').filter(Boolean);
  if (a.length < 2) return '';
  const ml = a.every(x => /\sml$/.test(x));
  if (!ml && a.length > 4) return a.length + ' varieties';
  return a.map(x => ml ? x.replace(/\s*ml$/, '') : x).join(' · ') + (ml ? ' ml' : '');
};
// Home page perfumes show the largest bottle: say so, and name the other sizes.
const pickLine = p => { const o = String(p.sizes || '').split('|').filter(x => x && x !== p.size); return `${p.size} bottle` + (o.length ? ` · also ${o.join(', ')}` : ''); };
// Selling price with the struck-through MRP and the percentage off.
export const priceBlock = (price, mrp, from = false) => `<span class="pr">${from ? '<small class="from">From</small> ' : ''}<b class="price">${inr(price)}</b>${mrp > price ? ` <s class="mrp" aria-label="MRP ${inr(mrp)}">${inr(mrp)}</s>` : ''}</span>`;

// Product card: the photo sits on warm paper and can be flipped (button, JS only) to show scent, notes, sizes and Add to cart on the back.
// `p.n` = number of sizes in the group (from the grouped query); `p.lcolor` = accent colour from Admin (optional).
// `o === true` = this card is in the first screen of a list: its photo loads at once instead of lazily (a list index passed by .map is ignored).
// Short description for the back of a card or product photo, in English and Hindi (Admin -> Products, saved per size group). The EN / हिं button switches every card at once.
export const blurb = (en, hi, cls) => en || hi ? `<div class="bk-d ${cls || ''}">${en ? `<p class="e" lang="en">${esc(en)}</p>` : ''}${hi ? `<p class="h" lang="hi">${esc(hi)}</p>` : ''}${en && hi ? '<button type="button" class="bk-lg" aria-label="Switch between English and Hindi"><span class="le">EN</span><span class="lh">हिं</span></button>' : ''}</div>` : '';
export function card(p, o) {
  const eager = o === true;
  const multi = p.n > 1, sold = p.stock <= 0, noun = nounOf(p.category), off = pctOff(p.mrp, p.price), sizes = p.pick ? pickLine(p) : sizeLine(p.sizes);
  const media = p.img ? `<img src="${esc(pimg(p.img, 'sm'))}"${/^\/products\//.test(p.img) ? ` srcset="${esc(pimg(p.img, 'xs'))} 360w, ${esc(pimg(p.img, 'sm'))} 560w" sizes="(max-width:860px) 46vw, 280px"` : ''} alt="${esc(p.name)} ${noun}" width="400" height="400" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : bottle(p.name, '', noun);
  const badge = sold ? '<span class="badge dark">Sold out</span>' : off ? `<span class="badge">${off}% off</span>` : '';
  const vars = lookVars(p.lcolor), href = `/product/${esc(p.slug)}`;
  const notes = String(p.notes || '').split(/[,|]/).map(x => x.trim()).filter(Boolean).slice(0, 4);
  const addBtn = sold ? '<span class="bk-un">Unavailable</span>' : multi ? `<a class="btn sm gold" href="${href}">Choose ${vLabel(p.grp).toLowerCase()}</a>` : `<button class="btn sm gold add" data-id="${p.id}" data-n="${esc(p.name + (p.size ? ' ' + p.size : ''))}" data-p="${p.price}" data-m="${p.mrp || 0}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add to cart</button>`;
  const back = `<div class="face fb"><small class="eyebrow">${esc(p.scent || p.category)}</small>${notes.length ? `<p class="bk-n">${notes.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}${p.b_en || p.b_hi ? blurb(p.b_en, p.b_hi) : p.intent ? `<p class="bk-i">${esc(p.intent)}</p>` : ''}${sizes ? `<p class="bk-s">${esc(sizes)}</p>` : ''}<div class="bk-f">${sold ? '' : `<b>${inr(p.price)}</b>`}${addBtn}</div></div>`;
  return `<article class="card reveal"${vars ? ` style="${vars}"` : ''}><div class="flip"><div class="fin"><div class="face ff"><a class="media" href="${href}" aria-label="${esc(p.name)}">${media}${badge}</a></div>${back}</div><button class="fbtn" type="button" aria-expanded="false" aria-label="Show notes and sizes">${ICON.flip}</button></div>
<button class="wish" data-wish="${p.id}" aria-label="Add to wishlist" aria-pressed="false">${ICON.heart}</button>
<div class="body"><small class="eyebrow">${esc(p.category)}${p.scent ? ' · ' + esc(p.scent) : ''}</small><h3><a href="${href}">${esc(p.name)}</a></h3>${p.name_hi ? `<p class="hi" lang="hi">${esc(p.name_hi)}</p>` : ''}<p class="tag">${esc(p.tagline)}</p>${sizes ? `<p class="sizes-l">${esc(sizes)}</p>` : ''}
<div class="foot">${sold ? '<span class="muted">Unavailable</span>' : priceBlock(p.price, p.mrp, multi && !p.pick)}${sold ? '' : multi ? `<a class="btn sm ghost" href="${href}">Choose ${vLabel(p.grp).toLowerCase()}</a>` : `<button class="btn sm add" data-id="${p.id}" data-n="${esc(p.name + (p.size ? ' ' + p.size : ''))}" data-p="${p.price}" data-m="${p.mrp || 0}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add</button>`}</div></div></article>`;
}

const navLinks = Object.entries(CATS).map(([k, c]) => `<a href="/collection/${k}">${esc(c.name)}</a>`).join('');

// Full-screen mobile menu (v34). It sits after the header, not inside it, so it can cover the whole screen.
function menu() {
  const arrow = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const items = [['/shop', 'Shop All', 'सभी खुशबुएँ'], ...Object.entries(CATS).map(([k, c]) => ['/collection/' + k, c.name, c.hi || ''])];
  const links = items.map(([h, n, hi], i) => `<a href="${h}" style="--i:${i}"><i>${String(i + 1).padStart(2, '0')}</i><span><b>${esc(n)}</b>${hi ? `<small lang="hi">${esc(hi)}</small>` : ''}</span>${arrow}</a>`).join('');
  const n = items.length;
  return `<div class="mnav" id="mnav" role="dialog" aria-modal="true" aria-label="Menu"><div class="mn-top"><a class="logo" href="/" aria-label="Itraveda home">ITRAVEDA<small lang="hi">${SITE.taglineHi}</small></a><button class="icon-btn" type="button" data-close aria-label="Close menu">${ICON.close}</button></div>
<nav class="mn-links" aria-label="Mobile">${links}</nav>
<div class="mn-foot" style="--i:${n}"><div class="mn-q"><a href="/about">Our Story</a><a href="/wishlist">Wishlist</a><a href="/account">My Account</a><a href="/contact">Contact</a><button type="button" data-open="search">${ICON.search} Search</button><button type="button" data-open="cart">${ICON.bag} Cart</button></div><p class="mn-note">Free shipping above ${inr(SITE.freeShipOver)} · Cash on Delivery available</p></div></div>`;
}

function header() {
  return `<a class="skip" href="#main">Skip to content</a><div class="topbar"><div class="wrap">${SITE.coupon ? `<span>Code <b>${esc(SITE.coupon.code)}</b>: ${inr(SITE.coupon.off)} off</span><i></i>` : ''}<span>Free shipping above ${inr(SITE.freeShipOver)}</span><i class="hide-m"></i><span class="hide-m">Cash on Delivery available</span><i class="hide-m"></i><span class="hide-m">Authentic attar &amp; perfume from Lucknow</span></div></div>
<header class="site-header"><div class="wrap hdr">
<button class="icon-btn menu-btn" data-open="menu" aria-label="Open menu" aria-expanded="false">${ICON.menu}</button>
<nav class="nav-l" aria-label="Main"><a href="/shop">Shop All</a>${navLinks}</nav>
<a class="logo" href="/" aria-label="Itraveda home">ITRAVEDA<small lang="hi">${SITE.taglineHi}</small></a>
<div class="hdr-actions"><button class="icon-btn" data-open="search" aria-label="Search">${ICON.search}</button>
<a class="icon-btn hide-s" href="/account" data-account aria-label="Account">${ICON.user}<span class="who" hidden></span></a>
<a class="icon-btn hide-s" href="/wishlist" aria-label="Wishlist">${ICON.heart}<span class="count" id="wc" hidden>0</span></a>
<button class="icon-btn" data-open="cart" aria-label="Open cart">${ICON.bag}<span class="count" id="cc" hidden>0</span></button></div></div>
</header>${menu()}`;
}

function footer(b, S) {
  const soc = SOCIALS.map(([k, n]) => [n, safeUrl(S['social_' + k])]).filter(x => x[1]);
  return `<footer class="site-footer"><div class="wrap fgrid">
<div><a class="logo f" href="/">ITRAVEDA<small lang="hi">${SITE.taglineHi}</small></a><p>Authentic Indian attar and perfumes, made in Lucknow and delivered across India.</p>
<p class="fine">${esc(SITE.disclaimer)}</p></div>
<div><h3>Shop</h3><a href="/shop">All products</a>${navLinks}</div>
<div><h3>Help</h3><a href="/account">My account</a><a href="/shipping-policy">Shipping</a><a href="/refund-policy">Returns &amp; refunds</a><a href="/faq">FAQ</a><a href="/about">Our story</a><a href="/contact">Contact us</a></div>
<div><h3>Stay in the loop</h3><p>New launches and offers, no spam.</p><form class="news" data-subscribe><input type="email" name="email" placeholder="Your email" required aria-label="Email"><button class="btn gold">Join</button></form>
${b.email ? `<p class="fine"><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>` : ''}${soc.length ? `<div class="social" aria-label="Follow us">${soc.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener me">${esc(n)}</a>`).join('')}</div>` : ''}</div></div>
<div class="wrap fbar"><span>© ${new Date().getFullYear()} ${esc(b.name)}, Lucknow. All rights reserved.</span><span><a href="/privacy-policy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/shipping-policy">Shipping</a> · <a href="/refund-policy">Refunds</a></span><span class="pay">UPI · Cards · Net Banking · COD</span></div></footer>`;
}

const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export const breadcrumbLD = (origin, items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + path }))
});

/**
 * page({env,request}, {title, desc, keywords[], path, body, ld[], image, noindex, scripts[], cache})
 */
export async function page({ env, request }, o) {
  const S = await getSettings(env), socialUrls = SOCIALS.map(([k]) => safeUrl(S['social_' + k])).filter(Boolean);
  const origin = siteOrigin(env, request), b = biz(env);
  const url = origin + (o.path ?? new URL(request.url).pathname);
  const kw = [...new Set([...(o.keywords || []), ...SITE.keywords])].slice(0, 22).join(', ');
  const pay = ['cod', env.RZP_KEY && env.RZP_SECRET && 'razorpay', env.CF_ID && env.CF_SECRET && 'cashfree'].filter(Boolean);
  const cfg = { wa: b.wa, ga: env.GA_ID || '', px: env.PIXEL_ID || '', ts: env.TURNSTILE_SITEKEY || '', phone: b.phone, pay, free: SITE.freeShipOver, fee: SITE.shipFee, cf: env.CF_ENV === 'sandbox' ? 'sandbox' : 'production', otp: !!(env.RESEND_KEY && env.MAIL_FROM), po: SITE.prepaid, gift: SITE.giftSlug, cp: SITE.coupon, dl: [range(SITE.processingDays), range(SITE.deliveryDays)] };
  const lds = [{ '@context': 'https://schema.org', '@type': 'OnlineStore', name: SITE.name, url: origin, slogan: SITE.tagline, ...(socialUrls.length && { sameAs: socialUrls }), address: { '@type': 'PostalAddress', addressLocality: 'Lucknow', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' } }, ...(o.ld || [])];
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">${o.noindex ? '<meta name="robots" content="noindex,nofollow">' : `<meta name="keywords" content="${esc(kw)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(url)}"><link rel="alternate" hreflang="en-IN" href="${esc(url)}">`}
<meta name="theme-color" content="#590007"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="${o.ogType || 'website'}"><meta property="og:site_name" content="Itraveda"><meta property="og:locale" content="en_IN"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(url)}">${o.image ? `<meta property="og:image" content="${esc(o.image.startsWith('http') ? o.image : origin + o.image)}">` : ''}
<meta name="twitter:card" content="${o.image ? 'summary_large_image' : 'summary'}"><meta name="twitter:title" content="${esc(o.title)}"><meta name="twitter:description" content="${esc(o.desc)}">
<link rel="preload" href="/fonts/inter-var.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/cormorant-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${VER}">${o.noindex ? '' : lds.map(ld).join('')}
<script>document.documentElement.className+=' js';window.ITR=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script></head>
<body class="${o.bodyClass || ''}">${header()}<main id="main">${o.body}</main>${footer(b, S)}
<script src="/app.js?v=${VER}" defer></script>${(o.scripts || []).map(s => `<script src="${s}?v=${VER}" defer></script>`).join('')}</body></html>`;
  return new Response(html, { status: o.status || 200, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': o.noindex || o.cache === 0 ? 'no-store' : 'public,max-age=60,s-maxage=120,stale-while-revalidate=600', link: [`</style.css?v=${VER}>; rel=preload; as=style`, `</app.js?v=${VER}>; rel=preload; as=script`, ...(o.hints || [])].join(', ') } });
}

export const notFound = (ctx, what = 'Page') => page(ctx, {
  title: `${what} not found | Itraveda`, desc: 'This page could not be found.', noindex: true, status: 404,
  body: `<section class="wrap narrow center pad"><h1>${esc(what)} not found</h1><p>The page you are looking for has moved or no longer exists.</p><a class="btn" href="/shop">Continue shopping</a></section>`
});
