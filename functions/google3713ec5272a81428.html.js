// Google Search Console ownership verification.
// Served from a Function (not a static file) so the exact URL /google3713ec5272a81428.html
// answers 200 with no redirect (Pages would otherwise redirect *.html to the extensionless URL).
export const onRequest = () => new Response('google-site-verification: google3713ec5272a81428.html', {
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public,max-age=3600' }
});
