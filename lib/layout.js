// Server-rendered page shell used by every storefront page.
import { esc, inr } from './util.js';
import { SITE, CATS, biz, siteOrigin } from './site.js';

const VER = '12'; // bump to bust the browser cache for style.css / app.js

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
  chat: svg('<path d="M4 5h16v11H9l-5 4V5Z"/>', 26)
};

// Elegant placeholder bottle, used until a product photo is uploaded.
const PAL = [['#6b1f2a', '#b8893b'], ['#7a3b12', '#e9b44c'], ['#24432f', '#a7c080'], ['#3b2a5c', '#c9a7e8'], ['#1c1f2a', '#b8893b'], ['#8a2b3a', '#f0b6a0']];
export function bottle(name, cls = '') {
  const h = [...String(name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), [a, b] = PAL[Math.abs(h) % PAL.length], id = 'g' + Math.abs(h);
  const label = esc(String(name).toUpperCase().slice(0, 11));
  return `<svg class="bottle ${cls}" viewBox="0 0 120 150" role="img" aria-label="${esc(name)} attar bottle"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="46" y="6" width="28" height="22" rx="4" fill="#b8893b"/><rect x="52" y="28" width="16" height="12" fill="#e9d3a0"/><rect x="22" y="40" width="76" height="98" rx="16" fill="url(#${id})"/><rect x="22" y="40" width="76" height="98" rx="16" fill="none" stroke="#e9d3a0" stroke-opacity=".7" stroke-width="2"/><rect x="31" y="50" width="9" height="78" rx="4.5" fill="#fff" opacity=".2"/><rect x="40" y="76" width="42" height="36" rx="3" fill="#fffaf2" opacity=".93"/><text x="61" y="90" text-anchor="middle" font-size="5.5" letter-spacing="1.4" fill="#6b1f2a" font-family="Georgia,serif">ITRAVEDA</text><text x="61" y="102" text-anchor="middle" font-size="6.5" fill="#2b2118" font-family="Georgia,serif">${label}</text></svg>`;
}

export const stars = n => `<span class="stars" role="img" aria-label="${Number(n).toFixed(1)} out of 5 stars">${Array.from({ length: 5 }, (_, i) => `<i class="${i < Math.round(n) ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`;

// Product card. `p.n` = number of sizes in the group (from the grouped query).
export function card(p) {
  const multi = p.n > 1, sold = p.stock <= 0;
  const media = p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)} attar" loading="lazy">` : bottle(p.name);
  return `<article class="card reveal"><a class="media" href="/product/${esc(p.slug)}" aria-label="${esc(p.name)}">${media}${sold ? '<span class="badge dark">Sold out</span>' : ''}</a>
<button class="wish" data-wish="${p.id}" aria-label="Add to wishlist" aria-pressed="false">${ICON.heart}</button>
<div class="body"><small class="eyebrow">${esc(p.category)}${p.scent ? ' · ' + esc(p.scent) : ''}</small><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}</a></h3>${p.name_hi ? `<p class="hi" lang="hi">${esc(p.name_hi)}</p>` : ''}<p class="tag">${esc(p.tagline)}</p>
<div class="foot"><b class="price">${multi ? '<small>From </small>' : ''}${inr(p.price)}</b>${sold ? '<span class="muted">Unavailable</span>' : multi ? `<a class="btn sm ghost" href="/product/${esc(p.slug)}">Choose size</a>` : `<button class="btn sm add" data-id="${p.id}" data-n="${esc(p.name + (p.size ? ' ' + p.size : ''))}" data-p="${p.price}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add</button>`}</div></div></article>`;
}

const navLinks = Object.entries(CATS).map(([k, c]) => `<a href="/collection/${k}">${esc(c.name)}</a>`).join('');

function header() {
  return `<a class="skip" href="#main">Skip to content</a><div class="topbar"><div class="wrap"><span>Free shipping above ${inr(SITE.freeShipOver)}</span><i></i><span>Cash on Delivery available</span><i class="hide-m"></i><span class="hide-m">Authentic attar &amp; perfume from Lucknow</span></div></div>
<header class="site-header"><div class="wrap hdr">
<button class="icon-btn menu-btn" data-open="menu" aria-label="Open menu" aria-expanded="false">${ICON.menu}</button>
<nav class="nav-l" aria-label="Main"><a href="/shop">Shop All</a>${navLinks}</nav>
<a class="logo" href="/" aria-label="Itraveda home">ITRAVEDA<small lang="hi">${SITE.taglineHi}</small></a>
<div class="hdr-actions"><button class="icon-btn" data-open="search" aria-label="Search">${ICON.search}</button>
<a class="icon-btn" href="/account" data-account aria-label="Account">${ICON.user}<span class="who" hidden></span></a>
<a class="icon-btn" href="/wishlist" aria-label="Wishlist">${ICON.heart}<span class="count" id="wc" hidden>0</span></a>
<button class="icon-btn" data-open="cart" aria-label="Open cart">${ICON.bag}<span class="count" id="cc" hidden>0</span></button></div></div>
<nav class="mnav" id="mnav" aria-label="Mobile"><a href="/shop">Shop All</a>${navLinks}<a href="/about">Our Story</a><a href="/account">My Account</a><a href="/contact">Contact</a></nav></header>`;
}

function footer(b) {
  return `<footer class="site-footer"><div class="wrap fgrid">
<div><a class="logo f" href="/">ITRAVEDA<small lang="hi">${SITE.taglineHi}</small></a><p>Authentic Indian attar and perfumes, made in Lucknow and delivered across India.</p>
<p class="fine">${esc(SITE.disclaimer)}</p></div>
<div><h4>Shop</h4><a href="/shop">All products</a>${navLinks}</div>
<div><h4>Help</h4><a href="/account">My account</a><a href="/shipping-policy">Shipping</a><a href="/refund-policy">Returns &amp; refunds</a><a href="/faq">FAQ</a><a href="/about">Our story</a><a href="/contact">Contact us</a></div>
<div><h4>Stay in the loop</h4><p>New launches and offers, no spam.</p><form class="news" data-subscribe><input type="email" name="email" placeholder="Your email" required aria-label="Email"><button class="btn gold">Join</button></form>
${b.email ? `<p class="fine"><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>` : ''}</div></div>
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
export function page({ env, request }, o) {
  const origin = siteOrigin(env, request), b = biz(env);
  const url = origin + (o.path ?? new URL(request.url).pathname);
  const kw = [...new Set([...(o.keywords || []), ...SITE.keywords])].slice(0, 22).join(', ');
  const pay = ['cod', env.RZP_KEY && env.RZP_SECRET && 'razorpay', env.CF_ID && env.CF_SECRET && 'cashfree'].filter(Boolean);
  const cfg = { wa: b.wa, ga: env.GA_ID || '', px: env.PIXEL_ID || '', ts: env.TURNSTILE_SITEKEY || '', phone: b.phone, pay, free: SITE.freeShipOver, fee: SITE.shipFee, cf: env.CF_ENV === 'sandbox' ? 'sandbox' : 'production', otp: !!(env.RESEND_KEY && env.MAIL_FROM), po: SITE.prepaid, gift: SITE.giftSlug };
  const lds = [{ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: origin, slogan: SITE.tagline, address: { '@type': 'PostalAddress', addressLocality: 'Lucknow', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' } }, ...(o.ld || [])];
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">${o.noindex ? '<meta name="robots" content="noindex,nofollow">' : `<meta name="keywords" content="${esc(kw)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(url)}"><link rel="alternate" hreflang="en-IN" href="${esc(url)}">`}
<meta name="theme-color" content="#4a1219"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${o.ogType || 'website'}"><meta property="og:site_name" content="Itraveda"><meta property="og:locale" content="en_IN"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(url)}">${o.image ? `<meta property="og:image" content="${esc(o.image.startsWith('http') ? o.image : origin + o.image)}">` : ''}
<meta name="twitter:card" content="${o.image ? 'summary_large_image' : 'summary'}"><meta name="twitter:title" content="${esc(o.title)}"><meta name="twitter:description" content="${esc(o.desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600&family=Noto+Serif+Devanagari:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=${VER}">${o.noindex ? '' : lds.map(ld).join('')}
<script>document.documentElement.className+=' js';window.ITR=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script></head>
<body class="${o.bodyClass || ''}">${header()}<main id="main">${o.body}</main>${footer(b)}
<script src="/app.js?v=${VER}" defer></script>${(o.scripts || []).map(s => `<script src="${s}?v=${VER}" defer></script>`).join('')}</body></html>`;
  return new Response(html, { status: o.status || 200, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': o.noindex || o.cache === 0 ? 'no-store' : 'public,max-age=300' } });
}

export const notFound = (ctx, what = 'Page') => page(ctx, {
  title: `${what} not found | Itraveda`, desc: 'This page could not be found.', noindex: true, status: 404,
  body: `<section class="wrap narrow center pad"><h1>${esc(what)} not found</h1><p>The page you are looking for has moved or no longer exists.</p><a class="btn" href="/shop">Continue shopping</a></section>`
});
