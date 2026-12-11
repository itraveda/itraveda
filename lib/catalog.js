// Shared product queries. Sizes of one fragrance share `grp` and collapse into one card.
import { CATS, SITE, DEFAULT_HEROES, catOk } from './site.js';
import { getSettings } from './settings.js';

// One row per group. SQLite takes the bare columns (slug, id, mrp, size ...) from the row with the lowest price,
// so a card always shows the cheapest size with its own MRP. `sizes` lists every live size, smallest price first.
const LOOK = `(select l.color from product_look l where l.key=coalesce(nullif(products.grp,''),products.slug)) as lcolor,
  (select b.en from product_blurb b where b.key=coalesce(nullif(products.grp,''),products.slug)) as b_en,(select b.hi from product_blurb b where b.key=coalesce(nullif(products.grp,''),products.slug)) as b_hi,`;
const grouped = (look, agg = 'min') => `select id,slug,name,name_hi,tagline,category,scent,${agg}(price) as price,mrp,pos,
  coalesce(nullif(notes,''),(select q.notes from products q where q.grp=products.grp and products.grp!='' and q.notes!='' limit 1),'') as notes,
  coalesce(nullif(intent,''),(select q.intent from products q where q.grp=products.grp and products.grp!='' and q.intent!='' limit 1),'') as intent,
  coalesce(case when img like '%-t.webp' then img end,(select q.img from products q where q.grp=products.grp and products.grp!='' and q.img like '%-t.webp' order by q.price limit 1),nullif(img,''),(select q.img from products q where q.grp=products.grp and products.grp!='' and q.img!='' limit 1),'') as img,
  ${look ? LOOK : ''}sum(stock) as stock,count(*) as n,size,grp,
  (select group_concat(size,'|') from (select q.size from products q where q.active=1 and q.price>0 and q.grp=products.grp and products.grp!='' order by q.price)) as sizes
  from products`;

// big: show the largest size of each fragrance (home page perfumes show the 100 ml bottle); the card then names the size instead of saying "From".
export async function listProducts(env, { cat, q, sort, limit, big } = {}) {
  const w = ['active=1', 'price>0', 'slug!=?'], a = [SITE.giftSlug]; // the gift add-on is not a shop item
  if (cat && catOk(cat)) { w.push('category=?'); a.push(CATS[cat].name); }
  if (q) { const l = '%' + String(q).replace(/[%_]/g, '').slice(0, 60) + '%'; w.push('(name like ? or name_hi like ? or tagline like ? or category like ? or "desc" like ?)'); a.push(l, l, l, l, l); }
  // products with a photo come first; with `big` the rows keep the order of the group's first size (the bare columns come from the 100 ml row)
  const order = { 'price-asc': 'price asc', 'price-desc': 'price desc', name: 'name collate nocase asc' }[sort] || (big ? `(img='') asc, ${['pos', 'id'].map(c => `(select min(q.${c}) from products q where coalesce(nullif(q.grp,''),q.id)=coalesce(nullif(products.grp,''),products.id)) asc`).join(', ')}` : '(img=\'\') asc, pos asc, id asc');
  const tail = ` where ${w.join(' and ')} group by coalesce(nullif(grp,''),id) order by ${order}${limit ? ' limit ' + (+limit | 0) : ''}`;
  // The product_look table comes from itraveda_all.sql; until it has been run the site simply shows the default colours.
  const agg = big ? 'max' : 'min', mark = rows => big ? rows.map(r => r.n > 1 ? { ...r, pick: 1 } : r) : rows;
  try { return mark((await env.DB.prepare(grouped(true, agg) + tail).bind(...a).all()).results); }
  catch { return mark((await env.DB.prepare(grouped(false, agg) + tail).bind(...a).all()).results); }
}

// Cheapest price per category and the biggest discount on the site, for the home page.
export async function priceSummary(env) {
  const { results } = await env.DB.prepare(`select category,min(price) as low,max(case when mrp>price then round((mrp-price)*100.0/mrp) else 0 end) as off from products where active=1 and price>0 and slug!=? group by category`).bind(SITE.giftSlug).all();
  const by = {}; let off = 0;
  for (const r of results) { by[r.category] = r.low; off = Math.max(off, r.off || 0); }
  return { by, off };
}

// Hero products for the home slider: the ones marked Hero in Admin (in hero order), each with its reason line and, if one was chosen in Admin -> Home hero,
// its own showcase photo (hero_img). How many are shown comes from the hero_max setting (1 to 6). Before any is marked, a default list is used.
export async function listHeroes(env, n) {
  if (!n) { const S = await getSettings(env); n = Math.max(1, Math.min(6, Math.round(Number(S.hero_max)) || 4)); }
  let keys = [], why = {}, pick = {};
  try {
    const r = await env.DB.prepare('select key,why from product_look where hero=1 order by hero_pos,key limit ?').bind(n).all();
    keys = r.results.map(x => x.key); for (const x of r.results) why[x.key] = x.why || '';
  } catch { /* table not made yet */ }
  if (!keys.length) keys = DEFAULT_HEROES.slice(0, n);
  try { for (const x of (await env.DB.prepare('select key,img from hero_pick').all()).results) pick[x.key] = x.img || ''; } catch { /* hero_pick is made by itraveda_all.sql; until then every hero uses its normal photo */ }
  let rows = [];
  try {
    rows = (await env.DB.prepare(`${grouped(false)} where active=1 and price>0 and slug!=? and coalesce(nullif(grp,''),slug) in (${keys.map(() => '?').join(',')}) group by coalesce(nullif(grp,''),id)`).bind(SITE.giftSlug, ...keys).all()).results;
  } catch { /* none */ }
  const by = new Map(rows.map(r => [r.grp || r.slug, r]));
  return keys.map(k => by.get(k) && { ...by.get(k), key: k, why: why[k] || '', hero_img: pick[k] || '' }).filter(Boolean);
}
