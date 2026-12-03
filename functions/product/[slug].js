import { esc, inr } from '../../lib/util.js';
import { SITE, CATS, catSlug, siteOrigin } from '../../lib/site.js';
import { page, card, bottle, stars, notFound, breadcrumbLD, ICON } from '../../lib/layout.js';

export async function onRequest(ctx) {
  const { env, params, request } = ctx, D = env.DB;
  const p = await D.prepare('select * from products where slug=? and active=1 and price>0').bind(params.slug).first();
  if (!p) return notFound(ctx, 'Product');
  const origin = siteOrigin(env, request), url = origin + '/product/' + p.slug;
  const [rvq, sibq, relq] = await Promise.all([
    D.prepare('select name,rating,text,created from reviews where product_id=? and approved=1 order by id desc limit 20').bind(p.id).all(),
    p.grp ? D.prepare('select slug,size,price,stock from products where grp=? and active=1 and price>0 order by price').bind(p.grp).all() : { results: [] },
    D.prepare("select id,slug,name,tagline,category,min(price) as price,img,sum(stock) as stock,count(*) as n,size from products where active=1 and price>0 and category=? and coalesce(nullif(grp,''),id)!=coalesce(nullif(?,''),?) group by coalesce(nullif(grp,''),id) order by id limit 4").bind(p.category, p.grp || '', p.id).all()
  ]);
  const rv = rvq.results, sib = sibq.results, rel = relq.results;
  const avg = rv.length ? rv.reduce((a, x) => a + x.rating, 0) / rv.length : 0;
  const title = p.name + (p.size ? ' ' + p.size : ''), sold = p.stock <= 0, ck = catSlug(p.category), cat = CATS[ck];
  const sizes = sib.length > 1 ? `<div class="sizes" role="group" aria-label="Size">${sib.map(s => `<a class="size${s.slug === p.slug ? ' on' : ''}${s.stock <= 0 ? ' out' : ''}" href="/product/${esc(s.slug)}" ${s.slug === p.slug ? 'aria-current="true"' : ''}>${esc(s.size)}<small>${inr(s.price)}</small></a>`).join('')}</div>` : '';
  const media = p.img ? `<img src="${esc(p.img)}" alt="${esc(title)} attar by Itraveda" width="800" height="800">` : bottle(p.name, 'big');
  const buy = sold ? '<p class="soldout"><b>Currently sold out</b></p>' : `<div class="buy"><label class="qty">Qty<select id="qty" aria-label="Quantity">${[1, 2, 3, 4, 5, 6].map(n => `<option>${n}</option>`).join('')}</select></label><button class="btn add" data-id="${p.id}" data-n="${esc(title)}" data-p="${p.price}" data-slug="${esc(p.slug)}" data-img="${esc(p.img || '')}">Add to cart</button><button class="wish inline" data-wish="${p.id}" aria-label="Add to wishlist" aria-pressed="false">${ICON.heart}</button></div>`;
  const rvHtml = rv.map(x => `<article class="rev">${stars(x.rating)} <b>${esc(x.name)}</b><p>${esc(x.text)}</p></article>`).join('') || '<p class="muted">No reviews yet. Be the first to share your experience.</p>';
  return page(ctx, {
    title: `${title} | Buy ${p.name} Attar Online | Itraveda`, desc: String(p.desc || p.tagline).slice(0, 155), path: '/product/' + p.slug,
    keywords: [p.name + ' attar', 'buy ' + p.name + ' attar', ...(cat?.keywords || [])], ogType: 'product', image: p.img || '',
    scripts: [],
    ld: [breadcrumbLD(origin, [['Home', '/'], ['Shop', '/shop'], ...(cat ? [[cat.name, '/collection/' + ck]] : []), [title, '/product/' + p.slug]]), {
      '@context': 'https://schema.org', '@type': 'Product', name: title, description: p.desc, sku: p.slug, brand: { '@type': 'Brand', name: 'Itraveda' }, ...(p.img && { image: [p.img.startsWith('http') ? p.img : origin + p.img] }), category: p.category,
      ...(rv.length && { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: rv.length } }),
      offers: { '@type': 'Offer', url, priceCurrency: 'INR', price: p.price, availability: sold ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', seller: { '@type': 'Organization', name: 'Itraveda' } }
    }],
    body: `<section class="wrap pad"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a>${cat ? ` / <a href="/collection/${ck}">${esc(cat.name)}</a>` : ''}</nav>
<div class="pdp"><div class="pdp-media">${media}</div><div class="pdp-info">
<small class="eyebrow">${esc(p.category)}</small><h1>${esc(title)}</h1>${rv.length ? `<p class="rate">${stars(avg)} <a href="#reviews">${avg.toFixed(1)} · ${rv.length} review${rv.length > 1 ? 's' : ''}</a></p>` : ''}
<p class="tag">${esc(p.tagline)}</p><p class="price-l"><b>${inr(p.price)}</b> <small>incl. all taxes</small></p>${sizes}${buy}
<ul class="perks"><li>${ICON.truck}<span>${p.price >= SITE.freeShipOver ? 'Free shipping on this order' : `Free shipping above ${inr(SITE.freeShipOver)}`} · delivery in ${SITE.deliveryDays} working days</span></li><li>${ICON.cash}<span>Cash on Delivery available</span></li></ul>
<div class="prose"><h2>About this fragrance</h2><p>${esc(p.desc)}</p>${ck === 'sankalp' ? `<p class="fine-d">${esc(SITE.disclaimer)}</p>` : ''}</div></div></div></section>
<section class="wrap narrow pad" id="reviews"><h2>Customer reviews</h2>${rvHtml}
<form class="box" id="rv" data-pid="${p.id}"><h3>Write a review</h3><label>Your name<input name="name" maxlength="40" autocomplete="name"></label><fieldset class="rating"><legend>Rating</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" value="${n}" id="r${n}"${n === 5 ? ' checked' : ''}><label for="r${n}" title="${n} stars">${ICON.star}</label>`).join('')}</fieldset><label>Your review<textarea name="text" rows="4" required minlength="5" maxlength="500"></textarea></label><button class="btn">Submit review</button><p class="msg" role="status"></p></form></section>
${rel.length ? `<section class="wrap pad alt"><div class="sec-h"><h2>You may also like</h2></div><div class="grid">${rel.map(card).join('')}</div></section>` : ''}`
  });
}
