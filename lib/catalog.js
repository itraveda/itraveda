// Shared product queries. Sizes of one fragrance share `grp` and collapse into one card.
import { CATS, SITE, catOk } from './site.js';

export async function listProducts(env, { cat, q, sort, limit } = {}) {
  const w = ['active=1', 'price>0', 'slug!=?'], a = [SITE.giftSlug]; // the gift add-on is not a shop item
  if (cat && catOk(cat)) { w.push('category=?'); a.push(CATS[cat].name); }
  if (q) { const l = '%' + String(q).replace(/[%_]/g, '').slice(0, 60) + '%'; w.push('(name like ? or name_hi like ? or tagline like ? or category like ?)'); a.push(l, l, l, l); }
  const order = { 'price-asc': 'price asc', 'price-desc': 'price desc', name: 'name collate nocase asc' }[sort] || 'id asc';
  const sql = `select id,slug,name,name_hi,tagline,category,scent,min(price) as price,img,sum(stock) as stock,count(*) as n,size,grp from products where ${w.join(' and ')} group by coalesce(nullif(grp,''),id) order by ${order}${limit ? ' limit ' + (+limit | 0) : ''}`;
  return (await env.DB.prepare(sql).bind(...a).all()).results;
}
