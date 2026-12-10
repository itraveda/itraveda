// Product feed for Google Merchant Center (free product listings in Search and Shopping, and for AI shopping assistants that read product catalogs).
// In Merchant Center: Products -> Feeds -> add a scheduled fetch of  https://yourdomain/feed.xml  (RSS 2.0 / Google format).
// Set shipping and returns in Merchant Center settings. Only products with a photo are listed (Google requires one).
import { SITE, siteOrigin } from '../lib/site.js';

const xml = s => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const money = n => Number(n || 0).toFixed(2) + ' INR';

export async function onRequest({ env, request }) {
  const o = siteOrigin(env, request), abs = u => /^https?:\/\//.test(u) ? u : o + String(u).replace(/^(\/products\/[\w.-]+)\.jpg$/, '$1.webp');
  const { results } = await env.DB.prepare("select id,slug,name,tagline,category,price,mrp,stock,img,desc,grp,size from products where active=1 and price>0 and slug!=? and img!='' order by id").bind(SITE.giftSlug).all();
  const items = results.map(p => {
    const title = p.name + (p.size ? ' ' + p.size : ''), sale = p.mrp > p.price;
    return `<item><g:id>${p.id}</g:id><g:title>${xml(title.slice(0, 150))}</g:title><g:description>${xml(String(p.desc || p.tagline || title).slice(0, 4900))}</g:description><g:link>${xml(o + '/product/' + p.slug)}</g:link><g:image_link>${xml(abs(p.img))}</g:image_link><g:availability>${p.stock > 0 ? 'in_stock' : 'out_of_stock'}</g:availability><g:price>${money(sale ? p.mrp : p.price)}</g:price>${sale ? `<g:sale_price>${money(p.price)}</g:sale_price>` : ''}<g:brand>Itraveda</g:brand><g:condition>new</g:condition><g:identifier_exists>no</g:identifier_exists>${p.grp ? `<g:item_group_id>${xml(p.grp)}</g:item_group_id>` : ''}${p.size ? `<g:size>${xml(p.size)}</g:size>` : ''}<g:product_type>${xml(p.category)}</g:product_type></item>`;
  }).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${xml(SITE.name)}</title><link>${xml(o)}</link><description>${xml(SITE.tagline)}</description>${items}</channel></rss>`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public,max-age=900,s-maxage=900', 'x-robots-tag': 'noindex' } });
}
