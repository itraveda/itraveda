import { esc } from '../../lib/util.js';
import { CATS, SITE, siteOrigin, catOk } from '../../lib/site.js';
import { page, card, notFound, breadcrumbLD } from '../../lib/layout.js';
import { listProducts } from '../../lib/catalog.js';

export async function onRequest(ctx) {
  const key = ctx.params.cat, c = catOk(key) ? CATS[key] : null;
  if (!c) return notFound(ctx, 'Collection');
  const sort = new URL(ctx.request.url).searchParams.get('sort') || '';
  const list = await listProducts(ctx.env, { cat: key, sort });
  const origin = siteOrigin(ctx.env, ctx.request), path = '/collection/' + key;
  const sorts = [['', 'Featured'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low']].map(([k, n]) => `<option value="${k}"${k === sort ? ' selected' : ''}>${n}</option>`).join('');
  return page(ctx, {
    title: c.title + ' | Itraveda', desc: c.blurb, path, keywords: c.keywords, noindex: !!sort,
    ld: [breadcrumbLD(origin, [['Home', '/'], ['Shop', '/shop'], [c.name, path]]), {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.h1, description: c.blurb, url: origin + path,
      mainEntity: { '@type': 'ItemList', itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: origin + '/product/' + p.slug, name: p.name })) }
    }],
    body: `<section class="wrap pad"><div class="page-h"><p class="eyebrow" lang="hi">${esc(c.hi)}</p><h1>${esc(c.h1)}</h1><p class="lead-s">${esc(c.blurb)}</p>${key === 'sankalp' ? `<p class="fine-d">${esc(SITE.disclaimer)}</p>` : ''}</div>
<div class="toolbar"><span class="muted">${list.length} product${list.length === 1 ? '' : 's'}</span><form method="get" class="sortf"><label>Sort <select name="sort" onchange="this.form.submit()">${sorts}</select></label></form></div>
${list.length ? `<div class="grid">${list.map((p, i) => card(p, i < 4)).join('')}</div>` : '<p class="center muted pad-s">This collection is being prepared. Please check back soon.</p>'}</section>`
  });
}
