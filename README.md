# Itraveda: Cloudflare Pages + D1

Server-rendered storefront (good for SEO) on Cloudflare Pages Functions and D1 (SQLite).
Payments: Razorpay, Cashfree and Cash on Delivery. The whole site is in English; only the tagline is in Hindi.

## What changed in this version
- Whole storefront rebuilt: home, shop (search, filter, sort), collections, product pages with sizes and reviews, cart drawer, wishlist, checkout, order confirmation, account, FAQ, story and policy pages.
- Content and policy numbers (free shipping above ₹999, ₹70 fee, delivery days) live in one file: `lib/site.js`.
- **Security and bug fixes:** admin role is only granted after email verification (OTP); admin rights are re-checked in the database; rate limits on login, OTP, orders, reviews and forms; stock is reserved atomically (no overselling); a Razorpay verify/webhook race that could show a paid order as failed is fixed; cancelling an expired order no longer restocks twice; prices are always taken from the database, never from the browser; photo upload accepts only images under 5 MB; admin pages escape all data; CSV export is safe against spreadsheet formula injection.
- Email OTP for sign-up and password reset (replaces the reset link). Order and shipping emails, contact form, newsletter.
- Cashfree sandbox mode, `/robots.txt` and `/sitemap.xml` generated from your domain.

## Setup (one time)
1. `npm i` then `npx wrangler login`
2. `npx wrangler d1 create itraveda-db`, then paste the `database_id` into `wrangler.toml`
3. **New database:** run these in order  
   `npx wrangler d1 execute itraveda-db --remote --file=schema.sql`  
   then `migrate_v2.sql`, `migrate_v3.sql`, `migrate_v4.sql`, `migrate_v5.sql`, `migrate_v6.sql`, and `products_seed.sql` (same command, different file).  
   **Existing database (already running the old site):** run only `migrate_v6.sql`. It adds the new tables and converts the old Hindi categories and descriptions to English.
4. Push to GitHub. Cloudflare → Workers & Pages → Create → Pages → connect the repo. Build command empty, output directory `public`.
5. Pages → Settings → Bindings: D1 `DB` = itraveda-db.
6. Pages → Settings → Variables and Secrets:

| Name | Purpose |
|---|---|
| `JWT_SECRET` | long random string (required) |
| `ADMIN_EMAIL` | your email; also receives order and contact emails |
| `SITE_URL` | `https://yourdomain.com` (used in emails, sitemap, SEO) |
| `RESEND_KEY`, `MAIL_FROM` | email, e.g. `Itraveda <orders@yourdomain.com>` (resend.com, verify your domain) |
| `RZP_KEY`, `RZP_SECRET`, `RZP_WEBHOOK_SECRET` | Razorpay |
| `CF_ID`, `CF_SECRET`, `CF_ENV` | Cashfree (`CF_ENV=sandbox` for testing) |
| `BIZ_NAME`, `BIZ_ADDR`, `GSTIN`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `WHATSAPP` | shown on invoices, contact page and footer (WhatsApp as `919XXXXXXXXX`) |
| `GST_RATE`, `HSN`, `SELLER_STATE` | invoice tax breakup (confirm with your CA) |
| `GA_ID`, `PIXEL_ID` | Google Analytics 4, Meta Pixel (optional) |
| `TURNSTILE_SITEKEY`, `TURNSTILE_SECRET` | spam protection (optional; set both or neither) |

7. Domain: Pages → Custom domains.
8. **Making yourself admin:** set `RESEND_KEY` and `MAIL_FROM`, open `/account`, create an account with exactly the `ADMIN_EMAIL` address and confirm the code. Then sign in at `/admin.html`.  
   Without email set up, no account can become admin automatically. Create the account, then run:  
   `npx wrangler d1 execute itraveda-db --remote --command="update users set role='admin' where email='you@example.com'"`
9. **Photo upload (optional):** create an R2 bucket `itraveda-img`, uncomment the 3 R2 lines in `wrangler.toml`, and add the binding `R2` in Pages → Bindings.
10. **Razorpay webhook:** Dashboard → Webhooks → `https://yourdomain.com/api/rzp-webhook`, event `payment.captured`, same secret as `RZP_WEBHOOK_SECRET`.

Local test: copy `.dev.vars.example` to `.dev.vars`, then `npm run dev`.

## Adding products
Admin → Products. For sizes, create one product per size with the same `group` and different `size` (6 ml, 12 ml). The shop shows one card ("From ₹349") and the product page shows size buttons. Products with price 0 cannot be turned on. The seeded perfumes and gifts start off with price 0; set the real price, stock, photo and description first. "Coastal Reign" is only an example name: do a trademark search first.

## Before you go live
1. Replace the dummy seed prices (₹499 / ₹349 / ₹599) in Admin.
2. Fill the business variables above so the contact page, footer and invoices show your real address, phone, email and GSTIN.
3. Have a lawyer/CA read the policy pages (`lib/pages.js`) and confirm the numbers in `lib/site.js`. Razorpay and Cashfree ask for these pages when activating.
4. Place a COD test order, then a Razorpay test-mode order (with the webhook), then switch to live keys.
5. Add GA4, Pixel and Turnstile keys, then submit `https://yourdomain.com/sitemap.xml` in Google Search Console.
6. Do not write health, cure or wealth claims in product descriptions.

## Notes
- Cart, wishlist and sign-in token are stored in the browser (localStorage).
- Online orders not paid within 30 minutes expire and stock returns; a late payment moves them back to paid.
- The checkout page shows prices from the database, and the server recomputes everything when the order is placed.
- To force browsers to reload CSS/JS after you change them, bump `VER` in `lib/layout.js`.
