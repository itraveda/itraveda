import { siteOrigin } from '../lib/site.js';

export const onRequest = ({ env, request }) => new Response(
  `User-agent: *\nDisallow: /admin\nDisallow: /admin.html\nDisallow: /api/\nDisallow: /checkout\nDisallow: /account\nDisallow: /invoice/\nDisallow: /order/\n\nSitemap: ${siteOrigin(env, request)}/sitemap.xml\n`,
  { headers: { 'content-type': 'text/plain', 'cache-control': 'public,max-age=3600' } });
