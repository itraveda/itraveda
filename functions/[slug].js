// Routes /shop, /about, /faq, /contact, policies, /account, /wishlist, /checkout.
// Anything else falls through to static files (style.css, app.js, admin.html) or a branded 404.
import { PAGES } from '../lib/pages.js';
import { notFound } from '../lib/layout.js';

export async function onRequest(ctx) {
  if (Object.hasOwn(PAGES, ctx.params.slug)) return PAGES[ctx.params.slug](ctx);
  const r = await ctx.next();
  return r.status === 404 ? notFound(ctx) : r;
}
