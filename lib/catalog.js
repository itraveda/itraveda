// Shared product queries. Sizes of one fragrance share `grp` and collapse into one card.
import { CATS, SITE, catOk } from './site.js';

// One row per group. SQLite takes the bare columns (slug, id, mrp, size ...) from the row with the lowest price,
// so a card always shows the cheapest size with its own MRP. `sizes` lists every live size, smallest price first.
const GROUPED = `select id,slug,name,name_hi,tagline,category,scent,min(price) as price,mrp,pos,
  coalesce(nullif(img,''),(select q.img from products q where q.grp=products.grp and products.grp!='' and q.img!='' limit 1),'') as img,
  sum(stock) as stock,count(*) as n,size,grp,
  (select group_concat(size,'|') from (select q.size from products q where q.active=1 and q.price>0 and q.grp=products.grp and products.grp!='' order by q.price)) as sizes
  from products`;

export async function listProducts(env, { cat, q, sort, limit } = {}) {
  const w = ['active=1', 'price>0', 'slug!=?'], a = [SITE.giftSlug]; // the gift add-on is not a shop item
  if (cat && catOk(cat)) { w.push('category=?'); a.push(CATS[cat].name); }
  if (q) { const l = '%' + String(q).replace(/[%_]/g, '').slice(0, 60) + '%'; w.push('(name like ? or name_hi like ? or tagline like ? or category like ? or "desc" like ?)'); a.push(l, l, l, l, l); }
  const order = { 'price-asc': 'price asc', 'price-desc': 'price desc', name: 'name collate nocase asc' }[sort] || '(img=\'\') asc, pos asc, id asc'; // products with a photo come first
  const sql = `${GROUPED} where ${w.join(' and ')} group by coalesce(nullif(grp,''),id) order by ${order}${limit ? ' limit ' + (+limit | 0) : ''}`;
  return (await env.DB.prepare(sql).bind(...a).all()).results;
}

// Cheapest price per category and the biggest discount on the site, for the home page.
export async function priceSummary(env) {
  const { results } = await env.DB.prepare(`select category,min(price) as low,max(case when mrp>price then round((mrp-price)*100.0/mrp) else 0 end) as off from products where active=1 and price>0 and slug!=? group by category`).bind(SITE.giftSlug).all();
  const by = {}; let off = 0;
  for (const r of results) { by[r.category] = r.low; off = Math.max(off, r.off || 0); }
  return { by, off };
}
