import { CATS, SITE, siteOrigin } from '../lib/site.js';

export async function onRequest({ env, request }) {
  const o = siteOrigin(env, request);
  const { results } = await env.DB.prepare('select slug from products where active=1 and price>0 and slug!=?').bind(SITE.giftSlug).all();
  const urls = ['/', '/shop', ...Object.keys(CATS).map(k => '/collection/' + k), '/about', '/faq', '/contact', '/shipping-policy', '/refund-policy', '/privacy-policy', '/terms', ...results.map(p => '/product/' + p.slug)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${o}${u}</loc></url>`).join('')}</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml', 'cache-control': 'public,max-age=3600' } });
}
