import { esc, inr, pimg, lookVars, ASSET_V } from '../../lib/util.js';
import { SITE, CATS, LEGACY, catSlug, siteOrigin, biz, nounOf, pctOff, range, vLabel } from '../../lib/site.js';
import { page, card, blurb, bottle, stars, notFound, breadcrumbLD, priceBlock, ICON } from '../../lib/layout.js';
import { listProducts } from '../../lib/catalog.js';

// Phase 4: glass-wrap spin. A product with a flat label (public/products/GROUP-label.webp) and a cut-out (GROUP-cut.webp) gets a Spin button.
// WRAP[group] = [bottle centre x, bottle radius, label top y, label bottom y], measured on the cut-out photo.
const WRAP = {
  bela: [204, 156, 432, 798], makarand: [175, 170, 438, 806],
  vasundhara: [170, 169, 440, 810], pramodvan: [167, 166, 448, 806], khas: [168, 168, 452, 812], chameli: [169, 166, 437, 810],
};
const hasAsset = async (env, origin, path) => { if (!env.ASSETS) return false; try { const r = await env.ASSETS.fetch(new Request(origin + path, { method: 'HEAD' })); return r.ok && /image/.test(r.headers.get('content-type') || ''); } catch { return false; } };

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export async function onRequest(ctx) {
  const { env, params, request } = ctx, D = env.DB;
  const origin = siteOrigin(env, request);
  const p = await D.prepare('select * from products where slug=? and active=1 and price>0').bind(params.slug).first();
  if (!p) { // an old single-size address goes to its new page
    const to = LEGACY[params.slug];
    return to ? Response.redirect(origin + (to.startsWith('/') ? to : '/product/' + to), 301) : notFound(ctx, 'Product');
  }
  const url = origin + '/product/' + p.slug, ck = catSlug(p.category), cat = CATS[ck];
  const [rvq, sibq, rel, gift, look, bl] = await Promise.all([
    D.prepare('select name,rating,text,created from reviews where product_id=? and approved=1 order by id desc limit 20').bind(p.id).all(),
    p.grp ? D.prepare('select slug,size,price,mrp,stock,img from products where grp=? and active=1 and price>0 order by price,id').bind(p.grp).all() : { results: [] },
    ck ? listProducts(env, { cat: ck, limit: 8 }) : [],
    D.prepare('select id,slug,name,price from products where slug=? and active=1 and price>0 and stock>0').bind(SITE.giftSlug).first(),
    (async () => { try { return await D.prepare('select color,why from product_look where key=?').bind(p.grp || p.slug).first(); } catch { return null; } })(), // table is made by itraveda_all.sql; missing = default colour
    (async () => { try { return await D.prepare('select en,hi from product_blurb where key=?').bind(p.grp || p.slug).first(); } catch { return null; } })() // short English / Hindi description for the flip side
  ]);
  const rv = rvq.results, sib = sibq.results, related = rel.filter(x => !(p.grp && x.grp === p.grp) && x.id !== p.id).slice(0, 4);
  const avg = rv.length ? rv.reduce((a, x) => a + x.rating, 0) / rv.length : 0;
  const noun = nounOf(p.category), title = p.name + (p.size ? ' ' + p.size : ''), sold = p.stock <= 0, off = pctOff(p.mrp, p.price);
  const img = p.img || sib.find(x => x.img)?.img || ''; // a size without its own photo shows the photo of another size
  let gal = []; try { gal = JSON.parse(p.images || '[]').filter(Boolean); } catch { /* none */ }
  if (!gal.length && img) gal = [img];
  const sizeList = sib.map(s => s.size).join(', ');
  const [ph, dt] = [range(SITE.processingDays), range(SITE.deliveryDays)], qv = ([a, b]) => ({ '@type': 'QuantitativeValue', minValue: a, maxValue: b, unitCode: 'DAY' });
  // Shipping details for Google (price and delivery time shown in search results). Numbers come from lib/site.js, so they always match the policy pages.
  const shipLD = { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: p.price >= SITE.freeShipOver ? 0 : SITE.shipFee, currency: 'INR' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: qv(ph), transitTime: qv(dt) } };
  const low = !sold && p.stock <= 5 ? `<p class="lowstock">Only ${p.stock} left in stock</p>` : '';
  const dlv = sold ? '' : `<div class="dlv"><label for="dpin">Check delivery date</label><div class="dlv-row"><input id="dpin" inputmode="numeric" maxlength="6" placeholder="Enter pin code" autocomplete="postal-code"><button class="btn sm ghost" type="button" id="dcheck">Check</button></div><p class="fld-hint" id="dres" aria-live="polite"></p></div>`;
  const shareBtn = `<p class="share-row"><button class="linkb" type="button" data-share="${esc(url)}" data-t="${esc(title)}">Share this ${noun === 'product' ? 'product' : 'fragrance'}</button></p>`;

  const sizes = sib.length > 1 ? `<div class="size-h">${vLabel(p.grp)} <small>${esc(p.size)}</small></div><div class="sizes" role="group" aria-label="${vLabel(p.grp)}">${sib.map(s => { const o = pctOff(s.mrp, s.price); return `<a class="size${s.slug === p.slug ? ' on' : ''}${s.stock <= 0 ? ' out' : ''}" href="/product/${esc(s.slug)}" ${s.slug === p.slug ? 'aria-current="true"' : ''}><b>${esc(s.size)}</b><span>${inr(s.price)}</span>${s.mrp > s.price ? `<s>${inr(s.mrp)}</s>` : ''}${o ? `<em>${o}% off</em>` : ''}</a>`; }).join('')}</div>` : '';
  const media = img ? `<img id="gmain" src="${esc(pimg(gal[0] || img))}" alt="${esc(title)} ${noun} by Itraveda" width="800" height="800"${/^\/products\//.test(gal[0] || img) ? ` srcset="${esc(pimg(gal[0] || img, 'sm'))} 560w, ${esc(pimg(gal[0] || img, 'md'))} 800w, ${esc(pimg(gal[0] || img))} 1200w" sizes="(max-width:860px) 100vw, 560px"` : ''} fetchpriority="high" decoding="async">` : bottle(p.name, 'big', noun);
  const thumbs = gal.length > 1 ? `<div class="pdp-thumbs" role="group" aria-label="Product photos">${gal.map((u, i) => `<button type="button" class="th${i ? '' : ' on'}" data-gthumb="${esc(pimg(u))}"${/^\/products\//.test(u) ? ` data-gmd="${esc(pimg(u, 'md'))}"` : ''} aria-label="Photo ${i + 1}"><img src="${esc(pimg(u, 'th'))}" alt="" width="72" height="72" loading="lazy" decoding="async"></button>`).join('')}</div>` : '';
  const wg = p.grp || p.slug, wb = WRAP[wg];
  const spin = wb && /^[\w-]+$/.test(wg) && (await Promise.all([hasAsset(env, origin, `/products/${wg}-cut.webp`), hasAsset(env, origin, `/products/${wg}-label.webp`)])).every(Boolean);
  const wrapCv = spin ? `<canvas class="wrapc" hidden data-cut="/products/${wg}-cut.webp?v=${ASSET_V}" data-label="/products/${wg}-label.webp?v=${ASSET_V}" data-g="${wb.join(',')}" role="img" aria-label="${esc(title)} bottle, drag to turn"></canvas>` : '';
  const wrapBtn = spin ? `<button class="wbtn" type="button" aria-pressed="false" aria-label="Turn the bottle"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="4"/><path d="M12 3a4 9 0 0 1 0 18a4 9 0 0 1 0-18"/></svg><span hidden>Photo</span></button>` : '';
  const addAttrs = `data-id="${p.id}" data-n="${esc(title)}" data-p="${p.price}" data-m="${p.mrp || 0}" data-slug="${esc(p.slug)}" data-img="${esc(pimg(img, 'th'))}"`;
  const buy = sold ? `<p class="soldout"><b>Currently sold out</b></p><form class="box notify" data-notify data-pid="${p.id}" novalidate><b>Tell me when it is back</b><div class="dlv-row"><input type="email" name="email" required maxlength="120" placeholder="Your email" autocomplete="email" aria-label="Your email"><button class="btn sm">Notify me</button></div><p class="msg" role="status"></p></form>` : `<div class="buy"><label class="qty">Qty<select id="qty" aria-label="Quantity">${[1, 2, 3, 4, 5, 6].map(n => `<option>${n}</option>`).join('')}</select></label><button class="btn add" ${addAttrs}>Add to cart</button><button class="wish inline" data-wish="${p.id}" aria-label="Add to wishlist" aria-pressed="false">${ICON.heart}</button></div>`;
  const rvHtml = rv.map(x => `<article class="rev">${stars(x.rating)} <b>${esc(x.name)}</b><p>${esc(x.text)}</p></article>`).join('') || '<p class="muted">No reviews yet. Be the first to share your experience.</p>';
  const b = biz(env), hi = p.name_hi ? `<p class="hi-l" lang="hi">${esc(p.name_hi)}</p>` : '';

  const cp = SITE.coupon && p.price > SITE.coupon.off ? SITE.coupon : null;
  const coupon = cp ? `<div class="cpn-strip"><span><b>Extra ${inr(cp.off)} off</b> with code <code>${esc(cp.code)}</code> at checkout<small>Pay as low as ${inr(p.price - cp.off)} for this ${p.size ? 'size' : 'item'}</small></span><button class="btn sm ghost" type="button" data-copy="${esc(cp.code)}">Copy code</button></div>` : '';
  const giftBtn = gift && !sold && p.slug !== SITE.giftSlug ? `<div class="gift-up">🎁 <span><b>Make it a gift</b><small>Add a gift box &amp; pouch for ${inr(gift.price)}</small></span><button class="btn sm ghost add" type="button" data-id="${gift.id}" data-n="${esc(gift.name)}" data-p="${gift.price}" data-m="0" data-slug="${esc(gift.slug)}" data-img="">Add</button></div>` : '';
  const notes = String(p.notes || '').split(/[,|]/).map(s => s.trim()).filter(Boolean).slice(0, 6);
  const meta = p.scent || notes.length || p.intent ? `<div class="pdp-meta">${p.scent ? `<p><b>Scent family</b>${esc(p.scent)}</p>` : ''}${notes.length ? `<p><b>Notes</b>${notes.map(n => `<span class="note">${esc(n)}</span>`).join('')}</p>` : ''}${p.intent ? `<p><b>When to wear</b>${esc(p.intent)}</p>` : ''}</div>` : '';
  // Back of the main photo (Flip button): reason line, scent, notes, when to wear, sizes. Everything comes from fields the product already has.
  const why = String(look?.why || '').slice(0, 120), sizeTxt = sib.length > 1 ? sib.map(x => x.size).join(' · ') : '';
  const flipBack = `<div class="face fb"><small class="eyebrow">${esc(p.scent || p.category)}</small>${why ? `<p class="bk-w">${esc(why)}</p>` : ''}${bl && (bl.en || bl.hi) ? blurb(bl.en, bl.hi, 'pdp') : ''}${notes.length ? `<div class="bk-g"><h4>Notes</h4><p class="bk-n">${notes.map(n => `<span>${esc(n)}</span>`).join('')}</p></div>` : ''}${p.intent ? `<div class="bk-g"><h4>When to wear</h4><p class="bk-i">${esc(p.intent)}</p></div>` : ''}${!why && !notes.length && !p.intent ? `<p class="bk-w">${esc(p.tagline)}</p>${p.desc ? `<p class="bk-i">${esc(String(p.desc).slice(0, 220))}</p>` : ''}` : ''}${sizeTxt ? `<p class="bk-s">${vLabel(p.grp)}: ${esc(sizeTxt)}</p>` : ''}</div>`;
  const freeLine = p.price >= SITE.freeShipOver ? 'Free shipping on this order' : `Free shipping above ${inr(SITE.freeShipOver)}`;
  const hrs = b.hours ? ' · ' + esc(b.hours) : '';
  const support = b.wa ? `<a href="https://wa.me/${b.wa}" rel="noopener"><b>WhatsApp support</b></a>${hrs}` : `<b>Need help?</b> <a href="/contact">Contact us</a>${hrs}`;
  const perks = `<ul class="perks"><li>${ICON.truck}<span><b>Dispatched in ${SITE.processingDays} working days</b> · delivery in ${SITE.deliveryDays} working days. ${freeLine}.</span></li><li>${ICON.cash}<span><b>Cash on Delivery</b> available</span></li><li data-prepaid hidden>${ICON.cash}<span></span></li><li>${ICON.shield}<span><b>Damaged in transit?</b> Tell us within ${SITE.returnWindow} of delivery with an unboxing photo and we will arrange a replacement or refund after checking.</span></li><li>${ICON.chat}<span>${support}</span></li></ul>`;
  const details = `<dl class="spec"><div><dt>Type</dt><dd>${esc(cap(noun === 'product' ? p.category : noun))}</dd></div>${p.size ? `<div><dt>${vLabel(p.grp)}</dt><dd>${esc(p.size)}</dd></div>` : ''}${sib.length > 1 ? `<div><dt>Also in</dt><dd>${esc(sib.filter(s => s.slug !== p.slug).map(s => s.size).join(', '))}</dd></div>` : ''}<div><dt>MRP</dt><dd>${p.mrp > p.price ? `${inr(p.mrp)} (you save ${inr(p.mrp - p.price)})` : inr(p.price)}</dd></div></dl>`;
  const nm = noun === 'product' ? p.name : p.name + ' ' + cap(noun);
  const sentence = `${title} ${noun === 'product' ? '' : noun + ' '}at ${inr(p.price)}${p.mrp > p.price ? ` (MRP ${inr(p.mrp)})` : ''}. `.replace(/\s+/g, ' ');

  const lcp = gal[0] || img, hints = lcp && /^\/products\//.test(lcp) ? [`<${pimg(lcp, 'sm')}>; rel=preload; as=image; imagesrcset="${pimg(lcp, 'sm')} 560w, ${pimg(lcp, 'md')} 800w, ${pimg(lcp)} 1200w"; imagesizes="(max-width:860px) 100vw, 560px"; fetchpriority=high`] : []; // main photo starts downloading with the page
  return page(ctx, {
    hints,
    title: `${title} | Buy ${nm} Online | Itraveda`, desc: (sentence + String(p.desc || p.tagline)).slice(0, 158), path: '/product/' + p.slug, bodyClass: 'pdp-page',
    keywords: [p.name + ' ' + noun, 'buy ' + p.name + ' ' + noun, ...(p.size ? [p.name + ' ' + p.size] : []), ...(cat?.keywords || [])], ogType: 'product', image: img,
    scripts: [],
    ld: [breadcrumbLD(origin, [['Home', '/'], ['Shop', '/shop'], ...(cat ? [[cat.name, '/collection/' + ck]] : []), [title, '/product/' + p.slug]]), {
      '@context': 'https://schema.org', '@type': 'Product', name: title, description: p.desc, sku: p.slug, ...(p.size && { size: p.size }), brand: { '@type': 'Brand', name: 'Itraveda' }, ...(gal.length && { image: gal.slice(0, 5).map(u => u.startsWith('http') ? u : origin + u) }), category: p.category,
      ...(rv.length && { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: rv.length } }),
      offers: {
        '@type': 'Offer', url, priceCurrency: 'INR', price: p.price, itemCondition: 'https://schema.org/NewCondition', availability: sold ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', seller: { '@type': 'Organization', name: 'Itraveda' }, shippingDetails: shipLD,
        ...(p.mrp > p.price && { priceSpecification: { '@type': 'UnitPriceSpecification', priceType: 'https://schema.org/ListPrice', price: p.mrp, priceCurrency: 'INR' } })
      }
    }],
    body: `<section class="wrap pad pdp-sec" data-vc data-id="${p.id}" data-n="${esc(title)}" data-p="${p.price}" data-cat="${esc(p.category)}"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a>${cat ? ` / <a href="/collection/${ck}">${esc(cat.name)}</a>` : ''}</nav>
<div class="pdp"${lookVars(look?.color) ? ` style="${lookVars(look.color)}"` : ''}><div class="pdp-gal"><div class="pdp-flip flip"><div class="fin"><div class="face ff"><div class="pdp-media">${media}${off ? `<span class="badge">${off}% off</span>` : ''}${wrapCv}</div></div>${flipBack}</div><button class="fbtn lbl" type="button" aria-expanded="false" aria-label="Show notes and sizes">${ICON.flip}<span>Flip</span></button>${wrapBtn}</div>${thumbs}<p class="pdp-hint">${spin ? 'Tap the photo to zoom · Spin the bottle · Flip for notes' : 'Tap the photo to zoom · Flip for scent notes'}</p></div><div class="pdp-info">
<small class="eyebrow">${esc(p.category)}</small><h1>${esc(title)}</h1>${hi}${rv.length ? `<p class="rate">${stars(avg)} <a href="#reviews">${avg.toFixed(1)} · ${rv.length} review${rv.length > 1 ? 's' : ''}</a></p>` : ''}
<p class="tag">${esc(p.tagline)}</p>
<p class="price-l"><b>${inr(p.price)}</b>${p.mrp > p.price ? ` <s class="mrp">${inr(p.mrp)}</s> <span class="off">${off}% off</span>` : ''}<small>Inclusive of all taxes</small></p>${low}${coupon}${sizes}${buy}${dlv}
${giftBtn}${meta}${perks}${shareBtn}
<div class="prose"><h2>About this ${noun === 'product' ? 'product' : 'fragrance'}</h2><p>${esc(p.desc)}</p>${ck === 'sankalp' ? `<p class="fine-d">${esc(SITE.disclaimer)}</p>` : ''}<h2>Details</h2>${details}</div></div></div></section>
${sold ? '' : `<div class="sbar" data-sbar hidden><div class="sb-p">${priceBlock(p.price, p.mrp)}<small>${esc(p.size || p.name)}</small></div><button class="btn add" type="button" ${addAttrs}>Add to cart</button></div>`}
<section class="wrap narrow pad" id="reviews"><h2>Customer reviews</h2>${rvHtml}
<form class="box" id="rv" data-pid="${p.id}"><h3>Write a review</h3><label>Your name<input name="name" maxlength="40" autocomplete="name"></label><fieldset class="rating"><legend>Rating</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" value="${n}" id="r${n}"${n === 5 ? ' checked' : ''}><label for="r${n}" title="${n} stars">${ICON.star}</label>`).join('')}</fieldset><label>Your review<textarea name="text" rows="4" required minlength="5" maxlength="500"></textarea></label><button class="btn">Submit review</button><p class="msg" role="status"></p></form></section>
${related.length ? `<section class="wrap pad alt"><div class="sec-h"><h2>You may also like</h2></div><div class="grid">${related.map(card).join('')}</div></section>` : ''}
<section class="wrap pad" id="recent" data-recent="${p.id}" hidden><div class="sec-h"><h2>Recently viewed</h2></div><div class="grid" id="recentgrid"></div></section>`
  });
}
