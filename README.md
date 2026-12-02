# Itraveda: Cloudflare Pages + D1 (free, baad me upgrade)
Stack: server-rendered HTML (SEO) · Cloudflare Pages Functions · D1 (SQLite) · Razorpay + Cashfree + COD

## Setup (ek baar)
1. `npm i` → `npx wrangler login`
2. `npx wrangler d1 create itraveda-db` → jo `database_id` mile use `wrangler.toml` mein paste karein
3. `npx wrangler d1 execute itraveda-db --remote --file=schema.sql`
4. VS Code se GitHub par push karein.
5. Cloudflare → Workers & Pages → Create → Pages → GitHub repo chunein (Build command khaali, output directory `public`).
6. Pages → Settings → Bindings: D1 `DB` = itraveda-db. Settings → Variables/Secrets: `JWT_SECRET` (lambii random line), `ADMIN_EMAIL` (aapka email), `RZP_KEY`, `RZP_SECRET`, `CF_ID`, `CF_SECRET` (Cashfree), `BIZ_NAME`, `GSTIN`, `BIZ_ADDR`
7. Domain: Pages → Custom domains → GoDaddy wala domain add karein; GoDaddy mein nameservers Cloudflare wale kar dein (Cloudflare "Add site" ke time batata hai).
8. `/checkout.html` par ADMIN_EMAIL se pehle Sign-up karein, phir `/admin.html` par login.
9. `public/robots.txt` mein YOURDOMAIN.com badlein.

Local test: `.dev.vars` mein upar ke secrets likh kar `npm run dev`.

## Dhyan dein
- Seed products ke daam (₹499/₹349) dummy hain; Admin se badlein.
- Razorpay/Cashfree ke charges aur approval apne dashboard par check karein; live key ke baad hi chalte hain.
- Photo ke liye Admin mein image URL daalte hain (baad mein Cloudflare R2 jod sakte hain).
- Invoice mein GST dar/HSN apne CA se pooch kar jodein. Product detail mein bimari/dhan ka daava na likhein.

## Extra (v2)
10. **Photo upload (optional):** Cloudflare → R2 → bucket `itraveda-img` banayein, `wrangler.toml` mein R2 wali 3 line uncomment karein, Pages → Bindings mein R2 `R2` jodein. Phir Admin mein photo seedha upload hogi.
11. **Razorpay webhook (payment pakka karne ke liye):** Razorpay Dashboard → Webhooks → URL `https://YOURDOMAIN.com/api/rzp-webhook`, event `payment.captured`, aur wahi secret Pages mein `RZP_WEBHOOK_SECRET` naam se daalein.
12. `GST_RATE` (default 18) variable daal kar invoice par GST breakup badal sakte hain; sahi dar/HSN CA se pooch lein.
13. Naye pages: `/account.html` (ग्राहक के ऑर्डर), `/collection/sankalp`, `/collection/traditional` (SEO).

## Extra (v3)
14. **Purane D1 ke liye:** `npx wrangler d1 execute itraveda-db --remote --file=migrate_v2.sql` (coupon, review, password-reset ke table). Naye setup mein schema.sql ke baad ye bhi chalayein.
15. **Email (order, shipped, password reset):** resend.com par free account, domain verify karein, Pages mein `RESEND_KEY` aur `MAIL_FROM` (jaise `Itraveda <orders@yourdomain.com>`) daalein. Bina inke site chalti hai, bas email nahi jaate.
16. Admin mein ab: coupon banana, review mangoor karna, product-wise bikri. Ordering mein coupon code box hai.

## Extra (v4): साइज़ (6 ml / 12 ml)
17. `npx wrangler d1 execute itraveda-db --remote --file=migrate_v3.sql` चलाएँ (migrate_v2 के बाद)।
18. Admin में हर साइज़ अलग प्रोडक्ट बनाएँ (अपना daam/stock), दोनों में `grp` एक जैसा (जैसे `bela`) और `size` अलग (6 ml, 12 ml) लिखें। दुकान की सूची में एक ही कार्ड ("₹349 से") दिखेगा और product page पर साइज़ के बटन आएँगे।

## Extra (v5)
19. `public/app.js` ke neeche `WA='91XXXXXXXXXX'` mein apna WhatsApp number daalein; har page par "WhatsApp par poochhein" button aa jayega.

## Extra (v6)
20. **Legal pages:** `public/privacy.html, terms.html, shipping.html, refund.html, contact.html` mein `[ ]` wali jagah apni asli jaankari bharein (pata, phone, email, GSTIN, din/samay). Live karne se pehle apne vakeel/CA se padhwa lein; Razorpay/Cashfree activation mein ye pages maange jaate hain.
21. **Abandoned payment:** online order 30 min tak paid na ho to apne aap `expired` ho kar stock wapas aa jata hai (Razorpay/Cashfree se status check karke). Baad mein payment aaye to order wapas `paid` ho jata hai.

## Extra (v7)
22. `npx wrangler d1 execute itraveda-db --remote --file=migrate_v4.sql` (tracking number, coupon expiry/limit).
23. **Google Analytics:** `public/app.js` ke neeche `GA=''` mein apna GA4 ID daalein. (Analytics lagane par Privacy page mein bhi likh dein.) Search Console mein sitemap `https://YOURDOMAIN.com/sitemap.xml` jama karein.
24. **Invoice:** Pages variable `HSN` daalein. Invoice number ab saal-wise (INV/2026-27/00001). CGST/SGST ya IGST ka alag hisaab abhi nahi hai: CA se pooch kar bataiye.
25. Admin mein: order ke saath tracking number, Orders CSV, coupon expiry aur limit.

## Extra (v8)
26. `npx wrangler d1 execute itraveda-db --remote --file=migrate_v5.sql` (ग्राहक का राज्य)।
27. **GST breakup:** Pages variable `SELLER_STATE` (अपना राज्य, जैसे `Uttar Pradesh`) और `GST_RATE` daalein. Ground par ग्राहक का राज्य वही हुआ तो invoice par CGST+SGST, वरना IGST दिखेगा। (दर और HSN CA से पक्का करें।)
28. **Spam रोक (Turnstile):** Cloudflare → Turnstile → site banayein. Site Key `public/app.js` mein `TS=''` mein, Secret Pages variable `TURNSTILE_SECRET` mein. Dono daalne par signup/login/forgot/review/order par automatic check lagega; khali chhodne par band rahega.

## Extra (v9)
29. `public/app.js` mein `PX=''` mein Meta Pixel ID daalein (PageView aur AddToCart track honge). Logo/favicon `public/favicon.svg` hai; apna asli logo ho to usse badal dein.

## GO-LIVE CHECKLIST (is order mein)
1. Setup steps 1-9 + migrate_v2..v5 chalayein  2. Legal pages mein `[ ]` bharein  3. Admin ke taur par pehle sign-up  4. Photos aur asli daam admin se daalein  5. COD test order, phir Razorpay **test-mode** order (webhook ke saath)  6. Sab theek ho to live keys daalein  7. Turnstile, GA4, Pixel IDs daalein  8. Search Console mein sitemap jama karein

## Extra (v10)
30. `npx wrangler d1 execute itraveda-db --remote --file=products_seed.sql` se baaki saare products (10 perfume, 4 pooja/gift, Shrikhand, Taruni) **band (inactive) aur daam 0** ke saath aa jayenge. Admin mein har ek ka asli daam, stock, photo aur description daal kar 'चालू' karein. Naye pages: /collection/perfume, /collection/gift. 'Coastal Reign' sirf example naam hai: trademark khoj ke baad hi rakhein.
