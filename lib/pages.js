// Server-rendered storefront pages that are not product/collection specific.
// Routed from functions/[slug].js (and functions/index.js for the home page).
import { esc, inr, pimg } from './util.js';
import { SITE, CATS, FAQ, biz, siteOrigin, catOk } from './site.js';
import { page, card, bottle, breadcrumbLD, ICON } from './layout.js';
import { listProducts, priceSummary, listHeroes } from './catalog.js';

const crumbs = (ctx, items) => breadcrumbLD(siteOrigin(ctx.env, ctx.request), items);
// Hero: one 3D card that holds the hero products (Admin > hero products). Only the first photo is loaded eagerly; app.js adds arrows, dots, swipe and the pointer tilt.
const H3D_PLATES = '<i class="h3d-p"></i>'.repeat(5);
const h3dWrap = (faces, n) => `<div class="hero-art h3d-wrap" data-h3d${n > 1 ? ' role="group" aria-roledescription="carousel" aria-label="Featured fragrances"' : ' aria-hidden="true"'}><div class="h3d" data-tilt><div class="h3d-sway"><div class="h3d-card">${H3D_PLATES}${faces}</div></div></div>${n > 1 ? `<div class="h3d-ui"><button type="button" class="h3d-nav" data-d="-1" aria-label="Previous fragrance" hidden>&#8249;</button><div class="h3d-dots">${Array.from({ length: n }, (_, i) => `<button type="button" class="h3d-dot${i ? '' : ' on'}" aria-label="Show fragrance ${i + 1}"></button>`).join('')}</div><button type="button" class="h3d-nav" data-d="1" aria-label="Next fragrance" hidden>&#8250;</button></div>` : ''}</div>`;
// Hero: the hero products (Admin > hero products) as v14-style 3D cards (cream face, maroon slab behind) in the v13 coverflow.
// The server draws the final 3D layout (--o / --ao), so nothing jumps when app.js starts; app.js adds arrows, dots, swipe, autoplay and the mouse tilt.
async function heroArc(ctx, list) {
  const L = list.slice(0, 6), n = L.length, wrap = o => ((o + n / 2) % n + n) % n - n / 2;
  if (n < 2) {
    const p = L[0], src = p.hero_img || p.img;
    return h3dWrap(`<a class="h3d-face on" href="/product/${esc(p.slug)}" aria-label="${esc(p.name)}"><img class="hero-img" src="${esc(pimg(src, 'sm'))}" alt="${esc(p.name)}" width="400" height="400" fetchpriority="high" decoding="async"><span class="h3d-txt"><b>${esc(p.name)}</b><i>${esc(p.why || p.tagline || '')}</i><em>From ${inr(p.price)} · Shop now \u2192</em></span></a>`, 1);
  }
  const items = L.map((p, i) => {
    const o = wrap(i), a = Math.abs(o), src = p.hero_img || p.img, own = /^\/products\//.test(src);
    const img = `<img src="${esc(pimg(src, 'sm'))}"${own ? ` srcset="${esc(pimg(src, 'xs'))} 360w, ${esc(pimg(src, 'sm'))} 560w, ${esc(pimg(src, 'md'))} 800w" sizes="(max-width:760px) 62vw, 300px"` : ''} alt="${esc(p.name)}" width="400" height="400"${i === 0 ? ' fetchpriority="high"' : ' loading="lazy" fetchpriority="low"'} decoding="async" draggable="false">`;
    return `<a class="hc-card${a < .5 ? ' on' : ''}${a > 1.6 ? ' far' : ''}" style="--o:${o.toFixed(3)};--ao:${Math.min(a, 3).toFixed(3)}" href="/product/${esc(p.slug)}" aria-label="${esc(p.name)}"${a > 1.6 ? ' aria-hidden="true" tabindex="-1"' : a < .5 ? '' : ' tabindex="-1"'}>${H3D_PLATES}<span class="hc-face">${img}<span class="h3d-txt"><b>${esc(p.name)}</b><i>${esc(p.why || p.tagline || '')}</i><em>From ${inr(p.price)} · Shop now \u2192</em></span></span></a>`;
  }).join('');
  const dots = L.map((p, i) => `<button type="button" class="h3d-dot${i ? '' : ' on'}" aria-label="Show ${esc(p.name)}"></button>`).join('');
  return `<div class="hero-art hc" data-hc role="group" aria-roledescription="carousel" aria-label="Featured fragrances"><div class="hc-stage"><div class="hc-track">${items}</div></div><div class="h3d-ui"><button type="button" class="h3d-nav" data-d="-1" aria-label="Previous fragrance" hidden>&#8249;</button><div class="h3d-dots">${dots}</div><button type="button" class="h3d-nav" data-d="1" aria-label="Next fragrance" hidden>&#8250;</button></div></div>`;
}
const rail = list => `<div class="grid rail">${list.map(card).join('')}</div>`;
const grid = list => list.length ? `<div class="grid">${list.map((p, i) => card(p, i < 4)).join('')}</div>` : '<p class="muted center pad-s">New fragrances are arriving soon. Please check back shortly.</p>';

// ---------------------------------------------------------------- home
export async function home(ctx) {
  const [attar, perfume, sankalp, home_, sum, heroes] = await Promise.all([
    listProducts(ctx.env, { cat: 'traditional', limit: 6 }), listProducts(ctx.env, { cat: 'perfume', limit: 6, big: true }),
    listProducts(ctx.env, { cat: 'sankalp', limit: 6 }), listProducts(ctx.env, { cat: 'gift', limit: 4 }), priceSummary(ctx.env), listHeroes(ctx.env)
  ]);
  const arc = heroes.length ? await heroArc(ctx, heroes) : null;
  const lcp = heroes.length ? (heroes[0].hero_img || heroes[0].img) : '/products/makarand-12ml-4.webp'; // the first hero photo is the biggest thing on screen: fetch it before the page has finished parsing
  const hints = /^\/products\//.test(lcp) ? [`<${pimg(lcp, 'xs')}>; rel=preload; as=image; imagesrcset="${pimg(lcp, 'xs')} 360w, ${pimg(lcp, 'sm')} 560w, ${pimg(lcp, 'md')} 800w"; imagesizes="(max-width:760px) 62vw, 300px"; fetchpriority=high`] : [];
  const origin = siteOrigin(ctx.env, ctx.request);
  const shot = {}; for (const p of [...attar, ...perfume, ...sankalp, ...home_]) if (p.img && !shot[p.category]) shot[p.category] = p.img; // best photo of each collection for its tile
  const tiles = Object.entries(CATS).map(([k, c]) => `<a class="tile" href="/collection/${k}">${shot[c.name] ? `<div class="tp"><img src="${esc(pimg(shot[c.name], 'sm'))}"${/^\/products\//.test(shot[c.name]) ? ` srcset="${esc(pimg(shot[c.name], 'xs'))} 360w, ${esc(pimg(shot[c.name], 'sm'))} 560w" sizes="(max-width:760px) 66vw, 232px"` : ''} alt="${esc(c.name)}" width="280" height="280" loading="lazy" decoding="async"></div>` : ''}<span lang="hi">${esc(c.hi)}</span><h3>${esc(c.name)}</h3><p>${esc(c.blurb.split(':')[0].split('.')[0])}</p>${sum.by[c.name] ? `<em>From ${inr(sum.by[c.name])}</em>` : ''}<b>Explore →</b></a>`).join('');
  const trust = [[ICON.truck, 'Free shipping', `On orders above ${inr(SITE.freeShipOver)}`], [ICON.cash, 'Cash on Delivery', 'Or pay by UPI, card, net banking'], [ICON.shield, 'Careful packing', 'Leak-proof, sturdy parcels'], [ICON.drop, 'Made in Lucknow', 'The city of attar']]
    .map(([i, t, d]) => `<div class="trust-i">${i}<div><b>${t}</b><span>${d}</span></div></div>`).join('');
  const offer = [sum.by['Traditional Attar'] && `Attar from ${inr(sum.by['Traditional Attar'])}`, sum.by.Perfumes && `Perfume from ${inr(sum.by.Perfumes)}`, sum.off >= 10 && `Up to ${sum.off}% off MRP`].filter(Boolean);
  const section = (title, href, list, alt) => list.length ? `<section class="wrap pad${alt ? ' alt' : ''}"><div class="sec-h"><h2>${title}</h2><a href="${href}">View all →</a></div>${rail(list)}</section>` : '';
  return page(ctx, {
    hints,
    title: 'Itraveda | Buy Attar & Perfume Online in India | Authentic, from Lucknow',
    desc: `Buy authentic Indian attar in 3, 6 and 12 ml and perfumes in 50 and 100 ml online from Lucknow${sum.by['Traditional Attar'] ? `, from ${inr(sum.by['Traditional Attar'])}` : ''}. Sankalp consecrated attars, Bela, Khas, Chameli and more. Delivery across India.`,
    path: '/', keywords: ['attar online India', 'Lucknow attar'],
    ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: origin, potentialAction: { '@type': 'SearchAction', target: origin + '/shop?q={q}', 'query-input': 'required name=q' } }],
    body: `<section class="hero"><div class="wrap hero-in"><div class="hero-copy"><p class="eyebrow gold-t" lang="hi">${SITE.taglineHi}</p><h1>${SITE.tagline}</h1><p class="lead">Authentic Indian attar and perfumes from Lucknow, the city where fragrance has been a craft for generations.</p>${offer.length ? `<p class="offer">${offer.map(esc).join(' · ')}</p>` : ''}<div class="hero-cta"><a class="btn gold" href="/shop">Shop all fragrances</a><a class="btn ghost light" href="/collection/sankalp">The Sankalp Collection</a></div></div>${arc || `${h3dWrap(`<div class="h3d-face on"><img class="hero-img" src="${pimg('/products/makarand-12ml-4.webp', 'sm')}" srcset="${pimg('/products/makarand-12ml-4.webp', 'xs')} 360w, ${pimg('/products/makarand-12ml-4.webp', 'sm')} 560w, ${pimg('/products/makarand-12ml-4.webp', 'md')} 800w" sizes="(max-width:760px) 64vw, 330px" alt="Itraveda Makarand attar, 12 ml" width="560" height="560" fetchpriority="high" decoding="async"><span class="h3d-txt"><span class="h3d-cap">ITRAVEDA · LUCKNOW</span></span></div>`, 1)}`}</div></section>
<section class="trust"><div class="wrap trust-g">${trust}</div></section>
<section class="wrap pad"><div class="sec-h"><h2>Shop by collection</h2></div><div class="deck" data-deck>${tiles}</div></section>
${section('Natural attar', '/collection/traditional', attar, true)}${section('Perfumes', '/collection/perfume', perfume)}${section('Sankalp Collection', '/collection/sankalp', sankalp, true)}${section('Pooja & Home', '/collection/gift', home_)}
<section class="story"><div class="wrap narrow center pad"><h2>Fragrance, the Lucknow way</h2><p>In our homes, attar is not just a scent. It is part of welcoming a guest, of prayer and of memory. Itraveda carries that tradition forward, in small bottles you can wear every day and gift with pride.</p><a class="btn ghost" href="/about">Read our story</a></div></section>
<section class="wrap narrow pad"><div class="sec-h"><h2>Good to know</h2><a href="/faq">All questions →</a></div>${FAQ.slice(0, 3).map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`
  });
}

// ---------------------------------------------------------------- shop
export async function shop(ctx) {
  const u = new URL(ctx.request.url), q = (u.searchParams.get('q') || '').trim().slice(0, 60), sort = u.searchParams.get('sort') || '';
  const cat = catOk(u.searchParams.get('cat')) ? u.searchParams.get('cat') : '';
  const list = await listProducts(ctx.env, { q, sort, cat });
  const href = (o) => { const p = new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), ...(sort && { sort }), ...o }); [...p].forEach(([k, v]) => { if (!v) p.delete(k); }); const s = p.toString(); return '/shop' + (s ? '?' + s : ''); };
  const chips = [['', 'All'], ...Object.entries(CATS).map(([k, c]) => [k, c.name])].map(([k, n]) => `<a class="chip${k === cat ? ' on' : ''}" href="${esc(href({ cat: k }))}">${esc(n)}</a>`).join('');
  const sorts = [['', 'Featured'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['name', 'Name A–Z']].map(([k, n]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${n}</option>`).join('');
  const searching = q || cat || sort;
  return page(ctx, {
    title: q ? `Search: ${q} | Itraveda` : 'Shop Attar & Perfume Online | Itraveda', desc: 'Browse the full Itraveda range: Sankalp consecrated attars, natural attars in 3, 6 and 12 ml, perfumes in 50 and 100 ml, gulab jal, camphor and more. Free shipping above ₹' + SITE.freeShipOver + '.',
    path: '/shop', noindex: !!searching,
    ld: [crumbs(ctx, [['Home', '/'], ['Shop', '/shop']])],
    body: `<section class="wrap pad"><div class="page-h"><h1>${q ? `Results for “${esc(q)}”` : 'Shop all'}</h1><p class="muted">${list.length} fragrance${list.length === 1 ? '' : 's'}</p></div>
<div class="toolbar"><div class="chips">${chips}</div><form method="get" action="/shop" class="sortf"><input type="hidden" name="q" value="${esc(q)}"><input type="hidden" name="cat" value="${esc(cat)}"><label>Sort <select name="sort" onchange="this.form.submit()">${sorts}</select></label></form></div>
${list.length ? grid(list) : `<div class="center pad-s"><p>Nothing matched your search.</p><a class="btn" href="/shop">Clear filters</a></div>`}</section>`
  });
}

// ---------------------------------------------------------------- about / faq / contact
export function about(ctx) {
  return page(ctx, {
    title: 'Our Story | Itraveda, Attar & Perfume from Lucknow', desc: 'Itraveda brings Lucknow’s attar tradition to your home: Sankalp consecrated attars, traditional attars and perfumes.', path: '/about',
    ld: [crumbs(ctx, [['Home', '/'], ['Our story', '/about']])],
    body: `<section class="wrap narrow pad prose"><h1>Our story</h1><p class="lead" lang="hi">${SITE.taglineHi}</p>
<p>Lucknow has been a city of attar for generations. Here, fragrance is part of how we welcome people, how we pray and how we remember. Itraveda was started to carry that tradition to every home in India, in bottles that are easy to gift and easy to wear.</p>
<h2>What we make</h2><p><b>Sankalp Collection.</b> Ved Mantra consecrated attars (6 ml and 12 ml) from the Pitambara temple in Datia, each built around an intention such as prosperity, enthusiasm, purity, love or calm. ${esc(SITE.disclaimer)}</p>
<p><b>Natural attar.</b> Bela, Khas, Shrikhand, Vasundhara, Jalaj, Chameli, Pramodvan, Taruni and Kumkum in 3 ml, 6 ml and 12 ml bottles.</p><p><b>Perfumes.</b> Fresh, oud-rich, bold and soft fragrances in 50 ml and 100 ml bottles for everyday and special occasions.</p>
<p><b>Pooja &amp; home.</b> Gulab jal, camphor, diffusers and car fragrance cones.</p>
<p><a class="btn" href="/shop">Start exploring</a></p></section>`
  });
}

export function faq(ctx) {
  return page(ctx, {
    title: 'FAQ | Shipping, Returns, Attar Care | Itraveda', desc: 'Answers on delivery time, shipping charges, Cash on Delivery, returns and how to apply attar.', path: '/faq',
    ld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, crumbs(ctx, [['Home', '/'], ['FAQ', '/faq']])],
    body: `<section class="wrap narrow pad"><h1>Frequently asked questions</h1>${FAQ.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}<p class="muted">Still have a question? <a href="/contact">Contact us</a>.</p></section>`
  });
}

export function contact(ctx) {
  const b = biz(ctx.env);
  const rows = [['Address', b.addr], b.phone && ['Phone', `<a href="tel:${esc(b.phone)}">${esc(b.phone)}</a>`], b.wa && ['WhatsApp', `<a href="https://wa.me/${b.wa}" rel="noopener">Chat with us</a>`], b.email && ['Email', `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`], b.gstin && ['GSTIN', esc(b.gstin)]].filter(Boolean)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${k === 'Address' ? esc(v) : v}</dd></div>`).join('');
  return page(ctx, {
    title: 'Contact Us | Itraveda', desc: 'Contact Itraveda for order help, gifting or wholesale questions.', path: '/contact',
    ld: [crumbs(ctx, [['Home', '/'], ['Contact', '/contact']])],
    body: `<section class="wrap pad two"><div><h1>Contact us</h1><p>Questions about an order, gifting or a fragrance? Write to us and we will reply as soon as we can.</p><dl class="info">${rows}</dl></div>
<form class="box" data-form="contact" novalidate><label>Your name<input name="name" required maxlength="80" autocomplete="name"></label><label>Email<input name="email" type="email" required maxlength="120" autocomplete="email"></label><label>Phone (optional)<input name="phone" inputmode="tel" maxlength="15" autocomplete="tel"></label><label>Message<textarea name="message" rows="5" required maxlength="1500"></textarea></label><button class="btn">Send message</button><p class="msg" role="status"></p></form></section>`
  });
}

// ---------------------------------------------------------------- policies
const legal = (path, title, desc, sections) => ctx => {
  const b = biz(ctx.env), contactLine = [b.email && `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`, b.phone && esc(b.phone)].filter(Boolean).join(' · ') || '<a href="/contact">our contact page</a>';
  return page(ctx, {
    title: `${title} | Itraveda`, desc, path, ld: [crumbs(ctx, [['Home', '/'], [title, path]])],
    body: `<section class="wrap narrow pad prose"><h1>${title}</h1>${sections(b, contactLine).map(([h, p]) => `<h2>${h}</h2>${p}`).join('')}<p class="muted"><small>Last updated: ${SITE.legalUpdated}</small></p></section>`
  });
};

export const shipping = legal('/shipping-policy', 'Shipping Policy', 'Processing time, delivery time and shipping charges at Itraveda.', (b, c) => [
  ['Processing', `<p>Orders are packed and handed to the courier within ${SITE.processingDays} working days.</p>`],
  ['Delivery time', `<p>Delivery usually takes ${SITE.deliveryDays} working days anywhere in India, depending on your city and the courier. Remote pin codes can take longer.</p>`],
  ['Shipping charges', `<p>Shipping is free on orders above ${inr(SITE.freeShipOver)}. Below that, a flat ${inr(SITE.shipFee)} applies. The final amount is shown at checkout.</p>`],
  ['Tracking', '<p>When your order ships we email you the tracking number, if one is available. You can also see order status in <a href="/account">your account</a>.</p>'],
  ['Packing', `<p>Bottles are packed to be leak-proof and sturdy. If a parcel arrives damaged, see our <a href="/refund-policy">returns and refunds policy</a>.</p>`],
  ['Questions', `<p>Write to us at ${c}.</p>`]
]);

export const refund = legal('/refund-policy', 'Returns & Refund Policy', 'Returns, replacements and refunds at Itraveda.', (b, c) => [
  ['Personal-use items', '<p>Attar and perfume are personal-use items, so opened or used bottles cannot be returned.</p>'],
  ['Damaged, leaking or wrong item', `<p>If your parcel arrives damaged, leaking or with the wrong item, tell us within ${SITE.returnWindow} of delivery with a photo or video of the parcel being opened. We will arrange a replacement or refund after checking.</p>`],
  ['Refunds', `<p>Approved refunds are made within ${SITE.refundDays} working days to the original payment method. For Cash on Delivery orders we refund by bank transfer or UPI.</p>`],
  ['Cancelling an order', `<p>You can cancel before the order is shipped. Contact us at ${c} with your order number.</p>`]
]);

export const privacy = legal('/privacy-policy', 'Privacy Policy', 'How Itraveda collects, uses and protects your information.', (b, c) => [
  ['Who we are', `<p>${esc(b.name)}, ${esc(b.addr)}.</p>`],
  ['What we collect', '<p>Name, phone, email, delivery address and order details when you order. If you create an account, your name, email, gender, date of birth and a securely hashed password. We use these to run your account and to send order and account emails. If you contact us or subscribe, the details you send.</p>'],
  ['How we use it', '<p>To fulfil and deliver orders, send invoices and order updates, provide support and, if you subscribed, send launch and offer emails. You can unsubscribe at any time by writing to us.</p>'],
  ['Who we share it with', '<p>Only the services we need to run the store: payment gateways (Razorpay, Cashfree), courier partners, our email provider (Resend) and spam protection (Cloudflare Turnstile). We do not sell your data. Card and UPI details are handled by the payment gateway and never stored by us.</p>'],
  ['Cookies and storage', '<p>Your cart, wishlist and sign-in are kept in your browser’s local storage. We may use Google Analytics or Meta Pixel to understand visits and measure ads.</p>'],
  ['Your rights', `<p>To see, correct or delete your data, write to ${c}.</p>`]
]);

export const terms = legal('/terms', 'Terms & Conditions', 'Terms of purchase at Itraveda.', (b, c) => [
  ['Products', `<p>Colours and bottle appearance in photos may differ slightly from the product. ${esc(SITE.disclaimer)}</p>`],
  ['Prices and payment', '<p>All prices are in Indian rupees and include applicable taxes. You can pay by UPI, card, net banking or Cash on Delivery. If a price or stock error occurs, we may cancel the order and refund any amount paid.</p>'],
  ['Safety', '<p>Fragrances may contain alcohol or oils. Keep away from fire, flame and children, avoid the eyes, and test a small area of skin first.</p>'],
  ['Governing law', '<p>These terms are governed by the laws of India. Courts at Lucknow have jurisdiction.</p>'],
  ['Contact', `<p>${c}</p>`]
]);

// ---------------------------------------------------------------- app shells (filled in by app.js)
const shell = (path, title, id, extra = {}) => ctx => page(ctx, { title: `${title} | Itraveda`, desc: title, path, noindex: true, body: `<section class="wrap pad ${extra.cls || 'narrow'}"><h1 class="page-title">${title}</h1><div id="${id}" aria-live="polite"><p class="muted">Loading…</p></div></section>` });
export const account = shell('/account', 'My account', 'account');
export const wishlist = shell('/wishlist', 'Wishlist', 'wishlist', { cls: '' });
export const checkout = shell('/checkout', 'Checkout', 'checkout', { cls: 'wide' });

export const PAGES = { shop, about, faq, contact, 'shipping-policy': shipping, 'refund-policy': refund, 'privacy-policy': privacy, terms, account, wishlist, checkout };
