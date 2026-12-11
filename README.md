# Latest update: 100 ml perfumes on the home page, photos on the site's colours, cleaner code (v60)

1. Run `itraveda_all.sql` once in D1 (safe to repeat), then commit and push. `public/style.css` is rebuilt and asset version is 56.
- **Home page perfumes show the 100 ml bottle** (its photo and price, with "100 ml bottle · also 50 ml" under the name). Opening a card goes to the 100 ml page, and the size picker there still lets people choose 50 ml. The order of the perfumes is unchanged and the /collection pages still list each perfume from its smallest size.
- **First photo of 44 products re-done** as a studio shot on the sage / beige / burgundy background (soft arch, burgundy outline, floor shadow), made from your own white-background product photos. New files are named `<photo>-t.webp` (with -xs, -sm, -md, -th sizes) in `public/products`. The SQL puts the new photo first in each product's gallery and keeps the old photos after it. A product whose first photo you changed in Admin is not touched. Products with no clean studio shot (Makarand 6 ml, Suvaas, Saurabhya 6 ml, Jalaj, Camphor, Shri Ram diffuser, Sankalp gift set, Shrikhand 3 ml) keep their old first photo, but a card now borrows another size's new photo when it has one (for example Shrikhand).
- The Kashmiri Oudh 50 ml studio photo has the name spelled "Kashmini Oudh" on the bottle, so it was not used. Please fix that photo if you can.
- **Cleaner and faster:** the first hero photo is preloaded (Link header), new photos are not blended twice on cards, price rows wrap neatly, and unused code was removed (old hero helpers, one unused function, unused imports).

# Latest update: home hero is now one 3D card slider, lighter and faster (v59)

Commit and push; nothing to run in D1. `public/style.css` and `public/app.js` were rebuilt from `src/`, asset version is 55, so browsers load the new hero.

- **Your hero products now appear on the 3D card** (Admin > hero products still controls which ones and their order, up to 6). Each slide shows the product photo, name, short line, and "From ₹… · Shop now →"; tap or click the card to open the product. If no hero products are chosen, a single Makarand card is shown.
- **Controls:** arrows, dots, swipe left/right on phones, left/right arrow keys, and a gentle auto-slide that pauses on hover/touch/focus and when the hero is off screen.
- **3D look:** cream-mat card with a stacked burgundy edge, soft floor shadow, glossy shine, slow idle float, and a tilt that follows the mouse on desktop. Switched off for visitors who prefer reduced motion and by the site's `calm` mode.
- **Design alignment:** the beige panel is part of the hero grid, so the card is always centred in it and the headline lines up with the logo at every width. On phones the card comes first on beige with a slanted edge, then the sage block with the text and buttons.
- **Lighter site:** the old coverflow slider and the unused arc gallery were removed (125 CSS rules and two script blocks). `style.css` is about 9.5 KB smaller and `app.js` about 2 KB smaller. Photos use proper `srcset` sizes, only the first slide loads at high priority, the animation pauses when off screen, and the hero uses CSS paint containment.
- Files changed: `lib/pages.js` (hero markup), `src/app.js` (slider + tilt), `src/style.css` (hero + cleanup).

# Latest update: new colour style, Option C (sage + warm beige + deep burgundy) (v57)

Commit and push. `public/style.css` and `public/app.js` were rebuilt from `src/`, and the asset version is now 53, so browsers fetch the new colours (product photos download once more). Also run `itraveda_all.sql` once in D1 (safe to repeat) for the flip-card descriptions below.

- **Palette (from the video):** deep burgundy `#590007` (top bar, footer, buttons, headings, badges), warm cream beige `#E8D2B5` (page background; cards are a lighter `#F3E5CF`), muted sage grey `#A5A79B` (header and the left half of the home hero).
- **Home hero:** sage on the left, beige on the right with a slanted edge, burgundy headline and buttons (plain sage on phones).
- **One accent colour:** burgundy replaces the old gold for buttons, badges, labels, focus rings and the cart count. On dark areas (top bar, footer, phone menu, flip-card back) it flips to beige so it stays visible.
- Also matched: browser theme colour, app icon, Razorpay payment window, order emails, invoice and admin panel.
- To change colours later, edit the `:root` values and the "v57 colour" block at the end of `src/style.css`, then run `npm i --no-save esbuild` and `node build.mjs`.
- Nothing changed in checkout, cart, payments, wallet, orders, SEO or product data.

# Flip-card descriptions checked and refined (v56)

- All 30 product groups (29 shop products + the gift box add-on) have an English and a Hindi flip-card description, shared by every size.
- Rechecked against internet sources: Gandharaja (the name means "king of fragrance", an old Indian name of the gardenia), Vasundhara (mitti attar: baked clay distilled in a copper deg, as in Kannauj), Khas (vetiver, the traditional hot-weather scent).
- Your own edits in Admin are kept: the three reworded descriptions only replace the older default if you have not edited them.

# Latest update: flip-card descriptions in English and Hindi (v55)

Commit and push, then run `itraveda_all.sql` once in D1 (safe to repeat; it never overwrites descriptions you edit). Photo/asset version is now 52, so photos download once more.

- **Every shop product (29 fragrances / items) now has a short description on the back of its card** (tap the flip button) and on the product page's flip side, in English and Hindi. An **EN / हिं** button on the card switches all cards at once and is remembered on that device.
- Written from research on how attars are made and what each note smells like (jasmine sambac for Bela, large-flowered jasmine for Chameli, vetiver for Khas, baked-clay "first rain" for Vasundhara, and so on). Sankalp wording stays faith-based, with no cure or income claims. Please read each one once and correct anything about your own product that differs.
- **Edit them in Admin -> Products -> edit a product -> Flip-card description (English / Hindi).** Saved for every size of that fragrance.
- On small phones the back of a card shows only the description, the language button and Add to cart (notes and sizes are on the product page); long text scrolls inside the card.

# Latest update: photo upload without R2, delivery and online-payment rules in Admin, secret Rs 1 test coupon (v54)

Run `node build.mjs` is NOT needed (public/app.js was patched in place; src/app.js has the same change). Commit and push, then run `itraveda_all.sql` once in D1 (safe to repeat).

- **Photo upload now works without R2.** Admin -> Products -> Photos -> Choose files saves the photo in the database (table `img_store`) when R2 is not connected, and in R2 when it is. The browser shrinks each photo first. Without R2 one photo copy must be under about 1.3 MB (use Quality: Medium or Low, or Size: Standard).
- **Delivery and online payment (Admin -> Settings -> "Delivery & online payment offer")**: free delivery from Rs 499, Rs 99 below that, 5% off for paying online with a Rs 500 maximum. All five numbers are editable and update the cart, checkout, product pages, FAQ, policy pages and the server total.
- **Secret payment-test coupon `PAYTEST1`** (Admin -> Settings -> "Payment test coupon"). A customer you allow pays Rs 1 in total for any cart: no delivery charge, no wallet, no online discount. Allow accounts in Admin -> Coupons -> PAYTEST1 -> Allowed accounts (the customer must already have an account). Change the code or switch it off in Settings whenever you like. Turn it off after testing.

# Latest update: 50 ml perfume box photo (v53)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 50.

- **Box photo (navy 50 ml box, 4 sides) added to all 10 perfumes in 50 ml**, as the second-last photo: Beyond Aura, Black Crown, Black Oudh, Creed Virgin, Kashmiri Oudh, Royal Beast, The Monarch, Urban King, Vellure, White Oudh. One shared file: `/products/perfume-box-50ml.webp`.
- The website on the picture was spelled "itravedafragance.in" (missing r). It was corrected to itravedafragrance.in before adding.
- Not added to 100 ml perfumes: their box is maroon and says 100 ML, while this picture shows the navy 50 ML box.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Taruni 6 ml and Car Fragrance Cone photos (v52)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 49.

- **Taruni 6 ml**: 5 photos (before: 1). White background, wooden-block shot, brand highlights, fragrance notes, then your real photo.
- **Car Fragrance Cone**: 11 photos (before: 3). Red on wooden stand, red white background, red benefits poster, brown white background, brown in car, brown close-up, brown in drawer, red on tray, then your 3 real photos.
- Not added: the red cone hanging in the car. Its tag reads "FRAGRAUES" instead of FRAGRANCE. Replace it when corrected.
- The real Taruni 6 ml photo in this batch was already on the product.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Shrikhand 3 ml and Taruni 3 ml photos (v51)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 48.

- **Shrikhand 3 ml**: 4 photos (before: 1). Sandalwood studio shot, fragrance notes, "Why choose Itraveda" poster, then your real photo.
- **Taruni 3 ml**: 6 photos (before: 1). White background, rose-petal shot, features, fragrance notes, gift box, then your real photo.
- Not added: the 6 Suvaas 12 ml pictures. Every one shows "Sunaas" on the bottle label (and the gift bag says "FRAGRNCE"). Replace them when corrected.
- The real Suvaas 12 ml, Shrikhand 3 ml and Taruni 3 ml photos in this batch were already on the products.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Royal Beast 100 ml, Shrikhand 6 ml and Ram diffuser photos (v50)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 47.

- **Royal Beast 100 ml**: 6 photos (before: 2). Golden smoke shot, white background, features poster, green nature shot, then your 2 real photos.
- **Shrikhand 6 ml**: 5 photos (before: 1). Dark studio shot, white background, attar features poster, gift box, then your real photo.
- **Jai Shri Ram diffuser**: 7 photos (before: 3). White background, close-up, key features, how-to-use guide, then your 3 real photos.
- **Shri Ram diffuser**: 5 photos (before: 3). Wall shot, four-room collage, then your 3 real photos.
- Not added: the Shrikhand fragrance-notes picture. It has spelling mistakes ("golden-margols", "ultre") and shows "Heart Notes" twice. Replace it when corrected.
- The real Royal Beast 100 ml and Shrikhand photos in this batch were already on the products.
- Check: the Shrikhand features poster says "Kannauj"; the diffuser close-up and features pictures show "ITRA VEDA" (two words) on the plug.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Gulab Jal and Royal Beast 50 ml photos (v49)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 46.

- **Gulab Jal**: 7 photos (before: 2). Rose hero shot, white background, brand highlights, fragrance notes, gift box, then your 2 real photos.
- **Royal Beast 50 ml**: 10 photos (before: 6). Golden smoke studio shot, white background, features poster, green nature shot, then your 6 real photos.
- The 6 real Royal Beast photos in this batch (bottle, box front, back, sides) were already on the product, so they were not added again. Royal Beast 100 ml is a different (frosted) bottle, so it was left unchanged.
- The Gulab Jal fragrance-notes picture lists jasmine, sandalwood and musk, while the label says 100% pure with no synthetic fragrance. Check this before running ads.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Mosaic Design 1, Om diffuser and Makarand photos (v48)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 45.

- **Diffuser, Design 1 (green flower mosaic)**: 8 photos (before: 4). White background, product poster, brand highlights, gifting poster, then your 4 real photos. These four pictures show a different "Itraveda" logo (leaf, with the registered mark) than the lotus logo used everywhere else. Replace them if that is not intended.
- **Diffuser, Om design**: 7 photos (before: 3). Wall shot, white background, features, how-to-use guide, then your real photos.
- **Makarand 6 ml**: 7 photos (before: 3). Four new pictures first (purple studio shot, purple notes poster, cream notes poster, wooden-box banner). The earlier picture with the "IRAVEDA" logo typo is now fifth.
- Your uncropped real mosaic photos in this batch are the same shots already on Design 1 (those were cropped square), so they were not added again.
- Still open: "Kashmini" pictures (Kashmiri Oudh 50 ml), "Survaas" vs "Suvaas".
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Mosaic diffuser (Design 2) photos (v47)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 44.

- **Diffuser, Design 2 (colourful mosaic)**: 10 photos (before: 4). Close-up, white background, wall shot, product features, how-to-use guide, four-room collage, then your 4 real photos.
- Your uncropped real photos in this batch are the same shots as the 4 already on the product (those were cropped square), so they were not added again.
- Still open: "Kashmini" / "IRAVEDA" typo pictures (replace when corrected) and "Survaas" vs "Suvaas".
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: pictures that were held back, now added (v46)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat). Photo version is now 43.

- **Kashmiri Oudh 50 ml**: 7 photos (before: 4). Three new pictures added after the close-up: white background, purple flat-lay, and the poster with the model. **All three say "Kashmini Oudh" (not Kashmiri). Replace them when corrected versions are ready.**
- **Makarand 6 ml**: new studio picture added first. **Its logo reads "IRAVEDA" (missing T). Replace it when a corrected version is ready.**
- Open question from the last update: "Survaas" on the Suvaas and Gift Set pictures vs "Suvaas" on the site.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Ganpati diffuser and Sankalp attar photos (v45)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat) so the live products pick up the new photo lists. Photo version is now 42 (photos download once more).

- **Ganpati diffuser**: 8 photos (before: 4). White background, wall shot, product features, 3-step usage guide, then your 4 real photos.
- **Saurabhya 6 ml**: 2 photos (new studio shot first, earlier photo kept).
- **Suvaas 6 ml**: 2 photos (new studio shot first, earlier photo kept). The new picture spells the name "Survaas", the site says "Suvaas": check which is right.
- **Sankalp Gift Set**: 3 photos (white-background box shot, benefits poster, earlier photo kept). Both new pictures also say "Survaas".
- The Makarand picture was not added because its logo reads "IRAVEDA" (missing T).
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Kashmiri Oudh 100 ml and Deer diffuser photos (v44)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat) so the live products pick up the new photo lists. Photo version is now 41 (photos download once more).

- **Kashmiri Oudh 100 ml**: 7 photos (before: 2). Hero shot, brand highlights, fragrance notes, white background, gift scene, then your 2 real photos.
- **Deer diffuser**: 9 photos (before: 4). Dark studio shot, white background, wall shot, 3-step usage guide, home-use collage, then your 4 real photos.
- The "Premium Amazon Product Features" picture was not added because it has the word Amazon on it.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Camphor, Gandharaja and Kashmiri Oudh photos (v43)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat) so the live products pick up the new photo lists. Photo version is now 40 (photos download once more).

- **Bhimseni Camphor** (product `camphor`): 7 photos (before: 3). Hero shot, benefits infographic, fragrance notes poster, white-background jar, then your 3 real photos.
- **Gandharaja 6 ml**: 6 photos (before: 1). Jasmine shot, white background, marble shot, wood shot, flat-lay, then your real photo.
- **Kashmiri Oudh 50 ml**: 4 photos (before: 2). Dark studio shot, close-up, your real photo, and the earlier real photo with the gift box kept at the end.
- Wide and tall photos are placed on a soft blurred background so nothing is cropped.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Creed Virgin photos (v42)

Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Then run `itraveda_all.sql` once more in D1 (safe to repeat) so the live products pick up the new photo lists. Photo version is now 39 (photos download once more).

- **Creed Virgin 50 ml and 100 ml now have 7 photos each** (before: 2 each). 50 ml: dark studio shot, white background, lime and spice, marigold and ribbon, flat-lay, then your two real photos. 100 ml: dark studio shot, brand highlights, fragrance notes, white background, gift scene, then your two real photos.
- Each photo is made in all five sizes the site uses. Tall phone photos and the 895 x 1120 pictures are placed on a soft blurred background so nothing is cropped.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO code.

# Latest update: Audit and polish (v41)

No database change. Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Version is now `?v=33` (photos download once more).

- **Broken product photos fixed.** The 360 px (`-xs`) and 800 px (`-md`) copies of the product photos were missing from the zip, so many cards and product pages showed empty image boxes. All 430 are now included (215 of each). `.gitattributes` no longer excludes them, so future zips carry them.
- **Phones: sideways wobble fixed** on Home (hero arc stuck out 5 px) and on product pages (photo strip pushed the page 50 px wider).
- **Phones: product photo is no longer cropped.** It is now a full square instead of a wide strip that cut off the bottle.
- **Phones: product rows** on Home start with a proper 16 px margin instead of snapping flush to the screen edge.
- **Smoother animation.** The collections fan now reads positions before moving cards (no feedback jitter), is gentler, and is switched off on wide screens where every card is visible, so text is sharp. Gentle zoom on card photos on hover, press feedback on buttons, no permanent GPU layers on cards.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO data.
- Still to do by you: Jalaj has no photo yet (shows the placeholder bottle).

# Latest update: Spin on four more attars (v40)

No database change. Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Version is now `?v=32`.

- **Spin added for Vasundhara, Pramodvan, Khas and Chameli** (all sizes of each). New files in `public/products/`: `GROUP-cut.webp` and `GROUP-label.webp` for each, made from the 6 ml crown-cap photo on white. One line each in the `WRAP` list in `functions/product/[slug].js`.
- The new cut-outs are also used by the home hero arc if you ever tick one of these as Hero.
- **When you add more images, prepare them the same way as these, so everything lines up:** cut-out = bottle only on a transparent background, WebP, 900 px tall, tightly cropped to the bottle (no gift box, stand or shadow), named `GROUP-cut.webp`; label = the front label of that cut-out unwrapped flat, named `GROUP-label.webp`; and the `WRAP` numbers (centre x, radius, label top y, label bottom y) must be measured on that same cut-out. If an image is cropped or sized differently, the arc, the Spin and the label will sit off. Send me the photo and I will make all three the same way.
- Not done on purpose: Kumkum, Taruni, Shrikhand, Gandharaja (3 ml and 6 ml photos are on a wooden stand, not white, so a clean cut-out is not possible without a new photo), Saurabhya, Chirantan, Chirantana, Suvaas (photos show the bottle beside a gift box). Send a clean photo of the bottle on white and I will add them the same way.

# Earlier update: Premium upgrade, Phase 4 (v39), glass-wrap Spin

No database change. Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Version is now `?v=31`.

**What is new**
- **Spin button on the product page** (small round button at the bottom left of the main photo) for Bela and Makarand. It swaps the photo for the cut-out bottle with its label wrapped round the glass on a canvas. It turns slowly by itself; drag it left or right to turn it by hand (it keeps a little momentum). Press Photo, Esc or a thumbnail to go back. Vertical swipes still scroll the page on phones.
- With reduced motion, Data Saver or 2G it does not turn by itself, but dragging still works.
- Cost: about 2 KB of script, plus the two label files and the cut-out, which load only when Spin is pressed. Nothing else changes for visitors who do not press it.
- Perfumes (flat bottles) do not get Spin on purpose: a label wrapped round a square bottle would look wrong.

**How to add Spin to another round bottle**
1. It needs `public/products/GROUP-cut.webp` (already used by the hero arc) and `public/products/GROUP-label.webp` (the flat label: the front label of the cut-out unwrapped, like `bela-label.webp`).
2. Add one line in `functions/product/[slug].js`, in the `WRAP` list at the top: `group: [bottle centre x, bottle radius, label top y, label bottom y]`, measured in pixels on the cut-out photo. Send me the cut-out and I will make both for you.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO data.

**Phases**: 1 (v33) cards, flip, look; 2 (v34) product page flip, menu; 3 (v35 to v38) hero arc, scroll motion, deck; **4 (this update) glass-wrap Spin.**

# Latest update: Phase 3 fix (v36)

No database change. Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Version is now `?v=30` (photos download once more).

- **Phone home screen.** The hero arc is shorter on phones, so the headline and the "Shop all fragrances" button show on the first screen (also on small 640 px-tall phones; there the reason line under the arc is hidden to save room).
- **Makarand cut-out fixed.** It had the wooden gift box in it; now only the bottle stands on the arc.
- **Beyond Aura cut-out fixed.** The red gift box beside the bottle is removed; only the bottle is left.
- **Kashmiri Oudh cut-out cleaned.** The blurry reflection of the wooden stand at the bottom of the bottle is mostly gone. A clean full-bottle photo on white would still give the best result.

# Latest update: Premium upgrade, Phase 3 (v35)

No database change. Run `npm i --no-save esbuild`, `node build.mjs`, commit and push. Version is now `?v=27`.

**What is new**
- **Home hero arc.** The single hero photo is replaced by an arc of your hero products: the first hero stands upright in the centre (Kashmiri Oudh), the next ones lean on the right and left. Under the arc: the centre product's name, its reason line and "From price · Shop now". Every bottle is a link to its product page.
- **Who is a hero.** Admin -> Products -> edit -> Look: tick Hero, set Hero order (1 = centre) and write the reason line. Up to 4 are shown (a 5th is ignored). Until any product is ticked, the site uses a default list (Kashmiri Oudh, Makarand, Bela, Black Oudh).
- **Scroll motion.** When you scroll, the arc rolls along its curve with inertia (faster scroll = more roll, with a little depth blur) and settles back. Off for reduced motion, Data Saver and 2G; the arc is then still, and still looks right.
- **Cut-out photos.** A hero stands free on the maroon when the file `public/products/GROUP-cut.webp` exists (GROUP is the product group, for example `kashmiri-oudh-cut.webp`). Without that file the hero sits on a paper tile, so nothing breaks. This zip has cut-outs for kashmiri-oudh, makarand, bela, black-oudh and beyond-aura. To add more: remove the background (remove.bg or similar), save as WebP about 900 px tall with a transparent background, and name it GROUP-cut.webp. No code change is needed.
- **Collections deck.** "Shop by collection" is now a row of cards that fan out like a deck: the card in the middle faces you, the others turn away and sit a little further back. On phones it swipes; on wide screens all cards show. Without JavaScript or with reduced motion it is a plain swipe row.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO data.

**Phases**
1. Phase 1 (v33): table, Admin Look box, paper cards, card flip, colour glow, page transitions.
2. Phase 2 (v34): product page Flip and drag-to-tilt, full-screen mobile menu.
3. **Phase 3 (this update):** hero arc with cut-outs, scroll motion, collections deck.
4. Phase 4 (optional): canvas glass-wrap effect for labels.

# Earlier update: Premium upgrade, Phase 2 (v34)

No database change this time. Run `npm i --no-save esbuild`, `node build.mjs` (rebuilds `public/app.js` and `public/style.css`), commit and push. Version is now `?v=26` (`lib/util.js` and `public/*.html`; this also refreshes cached product photos once).

**What is new**
- **Product page: Flip button.** A "Flip" button on the main photo turns it over: the reason line you wrote in Admin (Look), scent, all notes, when to wear and the sizes. Without notes it shows the tagline and a short description. Esc, the button (now "Photo") or choosing a thumbnail turns it back.
- **Drag to tilt.** Touch the photo (or drag with the mouse) and it leans toward your finger with a moving glare; let go and it settles back. Up and down swipes still scroll the page. Mouse hover tilt from Phase 1 also works on the big photo. Off for reduced motion, Data Saver and 2G.
- **Full-screen menu** (phones and tablets) replaces the small dropdown: big serif links with Hindi names, Our Story / Wishlist / My Account / Contact, and Search and Cart buttons (the header is hidden behind the menu). Close with the X, Esc or any link. Tab stays inside the menu, the page behind does not scroll, and it closes by itself if the screen becomes wide.
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO data.

**Phases**
1. Phase 1 (v33): database table, Admin Look box, paper cards, flip and tilt on cards, colour glow, page transitions.
2. **Phase 2 (this update):** product page Flip and drag-to-tilt, full-screen mobile menu.
3. Phase 3: hero cut-out photos, home hero arc with Kashmiri Oudh in the centre, scroll-speed motion, collections as a deck.
4. Phase 4 (optional): canvas glass-wrap effect for labels.

# Earlier update: Premium upgrade, Phase 1 (v33)

Run `npx wrangler d1 execute itraveda-db --remote --file=itraveda_all.sql` once (safe to run again). It only adds one new table, `product_look`. If you forget, the site still works with the default maroon colour; Admin just cannot keep the Look box until the table exists.
Then `npm i --no-save esbuild`, `node build.mjs` (rebuilds `public/app.js` and `public/style.css`), commit and push. Version is now `?v=25`.

**What is new**
- **Paper cards.** No white box any more: the photo sits on warm paper, text sits on the page. White-background photos melt into the paper (`mix-blend-mode:multiply`).
- **3D flip.** Every card has a small flip button (bottom right of the photo). It turns the photo over: scent, notes, "when to wear", sizes, price and Add to cart (or Choose size for fragrances with several sizes). Esc or the button flips it back. The card photo is still a normal link, so Google and screen readers see the products as before.
- **Tilt and glare** on desktop (mouse only): the card leans toward the pointer and light moves over it.
- **Colour per product.** Admin -> Products -> edit -> **Look**: accent colour, Hero switch, Hero order and a reason line (90 characters). Saved per size group, so every size of one fragrance shares it. The product page glows in that colour and the flip back uses a dark version of it. Empty colour = default maroon. Only `#rrggbb` is accepted (checked on the server).
- **Smooth page changes** (View Transitions, CSS only) in browsers that support it; the header stays fixed. Other browsers load pages as before.
- Motion is off for `prefers-reduced-motion`, Data Saver and 2G (the flip still works, just without animation).
- Nothing changed in checkout, cart, payment, wallet, orders, mail, invoices or SEO data.

**Phases (the rest of the plan)**
1. **Phase 1 (this update):** database table, Admin Look box, paper cards, flip and tilt on cards, colour glow, page transitions.
2. **Phase 2:** product page Flip button and drag-to-tilt on the main photo; designed full-screen mobile menu.
3. **Phase 3:** hero cut-out photos (transparent WebP), home hero arc with Kashmiri Oudh in the centre, scroll-speed motion, collections as a deck. Uses the Hero switch, order and reason line saved in Phase 1.
4. **Phase 4 (optional):** canvas glass-wrap effect for labels.

# Latest update: Hindi font (v32)

No database step. The Hindi text (tagline, product Hindi names) no longer loads the Noto Serif Devanagari font from Google; it uses the font already on the visitor's phone or computer (Noto, Kohinoor, Devanagari Sangam, Nirmala UI or Mangal). One download less on the first visit. To bring the Google font back, add `&family=Noto+Serif+Devanagari:wght@500` to the font link in `lib/layout.js`. Version is now `?v=24`.

# Latest update: faster site, round 5 (v31)

No database step. Deploy the files.
- **Lighter product cards.** Every product photo now also has a 360 px copy (`NAME-xs.webp`, about 12 KB instead of 28 KB on average). Cards let the phone or computer pick 360 px or 560 px by its screen, so most phones and normal computers download less than half the bytes for every card on Home, Shop, Collections and "You may also like". Photos made in Admin keep using the card-size copy they already have.
- Measured on the test database (compressed): page HTML about 3-5 KB, CSS 7 KB, JavaScript 12 KB; photos are by far the biggest part, so they were the last thing worth shrinking.

# Latest update: faster site, round 4 (v30)

No database step. Deploy the files.
- **Ad clicks now use the cache.** Every ad click carries a different tag (`?fbclid=...`, `?utm_...`, `gclid`, `campaign_id`, `ad_id`), so each one used to miss the page cache and hit the database. The cache now ignores those tags (search and filter words like `?q=` still count). Visitors still see and keep their own tags, so ad tracking is unchanged.
- **Next page opens faster.** When a visitor hovers or touches a product, collection or Shop link, the browser fetches that page quietly in advance (skipped on Data Saver and 2G).
- Version is now `?v=23`.
- Not done on purpose: the Hindi font (Noto Serif Devanagari) is still loaded from Google. Dropping it would save a download on the first visit but change how Hindi text looks, so that is your call.

# Latest update: faster site, round 3 (v29)

No database step. Deploy the files.
- **Product page photo is lighter.** Every product photo now also has an 800 px copy (`NAME-md.webp`). The big photo on the product page lets the phone or computer pick 800 px or 1200 px by its screen, so many visitors download about half the bytes for the first picture. Photos made in Admin are not affected (they keep a single full photo for the product page).
- **Early loading.** Every page now sends `Link: preload` headers for `style.css` and `app.js`; Cloudflare turns them into Early Hints, so the browser starts these downloads before the page HTML has fully arrived.
- Version is now `?v=22`.

# Latest update: faster site, round 2 (v28)

No database step. Deploy the files.
- **Smaller files.** `app.js` 47 KB -> 37 KB and `style.css` 35 KB -> 34 KB (about 14 KB and 8 KB after compression). **Edit the readable copies in `src/`**, then run `npm i --no-save esbuild` and `node build.mjs` to rebuild `public/app.js` and `public/style.css`, then bump `ASSET_V` in `lib/util.js` and `?v=` in `public/*.html`. (Editing `public/app.js` directly still works but it is unreadable.)
- **Google Analytics and Meta Pixel load later**: after the first tap or scroll, or after 2.5 seconds at most. Their events are queued until then and sent when the scripts arrive, so nothing is lost; a visitor who leaves within 2.5 seconds without touching the page will not be counted.
- **Off-screen sections and the footer are not drawn until near the screen** (`content-visibility`), which makes long pages start faster.
- Version is now `?v=21`.

# Latest update: photo types in Admin + site speed (v27)

Run `npx wrangler d1 execute itraveda-db --remote --file=itraveda_all.sql` once after deploying (safe to run again). It only adds one small table, `photo_types`. Nothing else in the database changes.

**Admin: photo types.** Admin -> Products -> edit a product -> Photos. Choose the **Type** (AI picture, Benefits picture, White background, Other, Real photo) and then add the photo (upload or link). New photos go into this order by themselves: AI -> Benefits -> White -> Other -> Real. The first photo is the main card photo.
- Every photo has a type menu. Photos added before this update show **Type?** and stay where they are (they sit between White and Other). Set their type and press **Auto-order** to sort the whole list. You can still move photos with the arrows; the order you save is the order the site shows.
- A product can now have up to **12** photos (it was 8; extra photos used to be dropped silently from the end).
- Photo types are saved in the `photo_types` table (one row per photo address).

**Admin: faster uploads for the site.** Each uploaded photo is now saved in 3 sizes in R2 (full, `-sm` for cards, `-th` for thumbnails), made in the browser. Before, product cards loaded the full-size photo. Old uploads keep working; if a small copy is missing the full photo is shown. Removing a photo in Admin deletes all 3 copies.

**Site speed.**
- Google Fonts no longer block the first paint (loaded in the background, text shows at once).
- The first 4 photos of Shop and Collection pages load immediately (before, all lazy), the rest stay lazy.
- Big photos re-compressed: 51 of the largest files are about 15% smaller (about 1.5 MB less in total). Version bumped to `?v=20` (`ASSET_V` in `lib/util.js`, `public/*.html`, fallback in `public/app.js`).
- Not changed on purpose: `app.js` (47 KB) and `style.css` (35 KB) are not minified because there is no build step; they are cached for a year after the first visit. 4 spare photos (`chirantan-12ml-1..4`) are not used by any product; they are kept in `public/products/`.

# Latest update: photo order for every product

Run `itraveda_all.sql` again (section 6). New photo order everywhere: 1) best AI-made picture, 2) picture with the benefits written on it, 3) white-background picture, 4) the rest, 5) real photos last. The first photo is the main card photo. Products that only have real photos keep their order. It is applied once; photo order you change later in Admin is not touched.

# Earlier update: admin sign-in fix + one database file

- **Fixed: admin sign-in and "Forgot password?" did nothing.** `public/admin.html` had a JavaScript typo (an apostrophe in "customer's wallet balance"), so none of the page's script ran. Fixed. Sign-in, forgot password, the Turnstile check and dashboard loading now also show a clear message instead of silently returning to the sign-in page.
- **New: reset admin password without email.** In Cloudflare add the variable `ADMIN_RESET_KEY` (16+ random characters). On the admin sign-in page press *Forgot password? -> Use recovery key instead*, enter the admin email, the key and a new password. If the `ADMIN_EMAIL` account exists but is not an admin yet, this also makes it an admin.
- **One database file: `itraveda_all.sql`** replaces `schema.sql`, `products_seed.sql` and every `migrate_v*.sql`. Safe to run again and again, on a new or an already-migrated database. It only creates what is missing and never overwrites your prices, stock, coupons, photos you changed, orders or users:
  `npx wrangler d1 execute itraveda-db --remote --file=itraveda_all.sql`
  (Products you deleted in Admin come back if they are in the standard list; switch them off instead of deleting.)

# Itraveda: Cloudflare Pages + D1

Server-rendered storefront (good for SEO) on Cloudflare Pages Functions and D1 (SQLite).
Payments: Razorpay, Cashfree and Cash on Delivery. The whole site is in English; only the tagline is in Hindi.

**Photo clean-up, order and speed (v26).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v26_photo_order.sql` once after deploying (safe to run again). What changed:
- 6 duplicate photos removed. The Gemini sparkle watermark was removed from 26 photos (the invisible SynthID mark cannot be removed).
- Every product now shows photos in the same order: white packshot, styled/lifestyle shots, real photos, infographic, model ads. The first photo is the card photo.
- Photos are WebP in three sizes: `NAME.webp` (1200 px, product page), `NAME-sm.webp` (cards) and `NAME-th.webp` (thumbnails). Code builds the right URL with `pimg()` in `lib/util.js`. Photos are `.webp` in the database too.
- Photos, `style.css` and `app.js` are cached for a year (`public/_headers`). The URL carries a version (`?v=18`). If you ever replace a photo under the same name, or edit `style.css` or `app.js`, bump `ASSET_V` in `lib/util.js` and change `?v=18` in `public/*.html` and in `public/app.js` (fallback).
- Home page: each collection tile shows a product photo, and every list shows products with photos first.
- Videos re-encoded (28 MB to 11 MB).

**New product photos (v25).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v25_photos.sql` once after deploying (safe to run again). It attaches 5 photos (in `public/products/`) to Chameli 3 ml.

**New product photos (v24).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v24_photos.sql` once after deploying (safe to run again). It attaches photos (in `public/products/`) to Camphor, Gandharaja 6 ml, Creed Virgin 50 ml and 100 ml, Chirantan 12 ml and Chameli 6 ml.

**New product photos (v23).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v23_photos.sql` once after deploying (safe to run again). It attaches photos (in `public/products/`) to Kumkum 3 ml, Khas 3 ml and 6 ml, Kashmiri Oudh 100 ml and 50 ml, and Vellure 50 ml.

**Diffuser lamp varieties + Makarand 12 ml photos (v22).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v22_lamp_varieties.sql` once after deploying (after v21; safe to run again). The Diffuser product now has a **Variety** menu (Om, Ganpati, Deer, Shri Ram, Jai Shri Ram, Design 1, Design 2), each with its own photos. The old `diffuser` product becomes the Om variety; the six new ones copy its price, MRP and stock, so set per-variety prices/stock in Admin if they differ. The same file gives Makarand 12 ml its own 6 photos. Short videos of every lamp are in `public/videos/` (`diffuser-om.mp4`, `-ganpati`, `-deer`, `-shri-ram`, `-jai-shri-ram`, `-design-1`, `-design-2`); product pages do not play videos yet, so they are stored only.

**New product photos (v21).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v21_photos.sql` once after deploying (safe to run again). It attaches photos (in `public/products/`) to Gulab Jal (2) and Car Fragrance Cone (3).

**New product photos (v20).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v20_pramodvan_photos.sql` once after deploying. It attaches photos (in `public/products/`) to Pramodvan 3 ml and 6 ml.

**New product photos (v19).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v19_photos.sql` once after deploying. It attaches photos (in `public/products/`) to Urban King 50 ml, The Monarch 50 ml and 100 ml, Taruni 3 ml and 6 ml, Royal Beast 50 ml and 100 ml, Shrikhand 3 ml and 6 ml, Suvaas 12 ml and Saurabhya 12 ml.

**New product photos (v17).** Run `npx wrangler d1 execute itraveda-db --remote --file=migrate_v17.sql` once after deploying. It attaches photos (in `public/products/`) to Bela 3 ml and 6 ml, Beyond Aura 50 ml and 100 ml, Black Crown 50 ml and 100 ml, Black Oudh 50 ml and 100 ml, White Oudh 50 ml and 100 ml, Vellure 50 ml, Urban King 100 ml, Vasundhara 3 ml and 6 ml, and Kashmiri Oudh 50 ml.

## v18: security hardening + speed
Nothing breaks if you skip the database step. Optional: run `migrate_v13.sql` once (extra indexes only).
**Security**
- **Security headers on every page and API answer.** Before, `public/_headers` only covered static files; pages and the API are made by Functions and got no headers. The new `functions/_middleware.js` adds them everywhere: no framing (clickjacking), `nosniff`, referrer policy, HSTS for one year, and a Content-Security-Policy that blocks plugins, `<base>` tricks and framing and keeps forms posting to this site only. (A full script-source policy is not added on purpose: Razorpay, Cashfree, Analytics, Meta Pixel and Turnstile need inline and third-party scripts, and a wrong policy would stop payments.)
- **Rate limiter is atomic.** Two requests at the same instant could both pass a limit before; now one SQL statement counts and decides.
- **Login:** extra limits per email (30 per 15 min) and per internet connection (60 per 15 min) against guessing spread over many IPs; an unknown email now takes the same time as a wrong password, so timing no longer shows which emails have accounts.
- Admin routes use the role that was just re-read from the database (one query less per admin call, same protection).
- The invoice can no longer fail with a server error if the site address is too long for the QR generator.
**Speed**
- **Edge cache** for public pages (2 min), the product list and uploaded photos, so most visits do not touch D1 or R2. Pages with a sign-in, cart, checkout, orders, invoices, admin and anything with an Authorization header are never cached. Prices and stock are always re-checked by the server when an order is placed.
- Reordering products is one batched write instead of one query per product.
- Browser cache version bumped (`VER` = 15).
**Please check on your side (cannot be fixed in code):** `JWT_SECRET` must be a long random string (40+ characters); keep `RESEND_KEY`, `RZP_SECRET`, `CF_SECRET` and `SR_PASSWORD` only in Cloudflare variables, never in the repo; turn on Turnstile (`TURNSTILE_SITEKEY` + `TURNSTILE_SECRET`) to stop bots on signup, login and orders.

## v17: ITRA100 gone for good + audit fixes
No database change is required (running `migrate_v12.sql` once is still good to clean old rows, but not needed).
- **ITRA100** is now blocked in the code itself (`RETIRED_COUPONS` in `lib/site.js`): checkout refuses it, it is deleted from the database automatically (when anyone tries it, and whenever Admin → Coupons is opened), and Admin cannot create it again. NEW10, ITRAVEDA25 and every other coupon are untouched.
- Late payment on an order that had already expired now takes the coupon use back again, so a once-per-customer coupon (like NEW10) cannot be used twice that way.
- A malformed cart line in an order request no longer causes a server error.
- Setting "Coupon + wallet most ₹ off" to 0 now means no limit for the wallet too (before, it blocked the wallet while the coupon had no limit).
- The gift add-on page is no longer listed in `sitemap.xml`; `/signature.png` is served without invoking a Function.
- Browser cache version bumped (`VER` in `lib/layout.js`) so visitors get the new `app.js` at once.

## v16: ITRA100 removed
Run `migrate_v12.sql` (or press Delete next to ITRA100 in Admin → Coupons). The top-bar offer, the coupon strip on product pages, the cart note and the checkout chip for it are gone. NEW10 (new customers), ITRAVEDA25 (secret) and every other coupon stay active.

## v15: professional invoice, signature + stamp, verification, invoice by email
No database change. Replace the files and deploy.
- **Invoice** (`/invoice/<order ref>`): redesigned A4 layout that prints on one page and reads well on a phone. Seller block with legal name, address and GSTIN, buyer and delivery address, item table with HSN, totals with coupon / wallet / online discount, amount in words, GST summary (CGST+SGST or IGST), amount paid or balance due, terms, and a signature block: **"For VINDHYA ENTERPRISES"** with the proprietor's signature (`public/signature.png`, also embedded in `lib/sign.js`) and a round blue company stamp (drawn by `stamp()` in `lib/invoice.js`). No external fonts or images, so it loads fast.
- **Verification.** Every invoice has a QR code and a code like `12-A1B2C3D4E5` (a keyed hash, so nobody can invent one). `/verify/<code>` confirms the invoice is genuine and shows invoice number, date, value, payment state and the buyer's name hidden as `R•••• K••••`; no address or phone is shown. `/verify` lets someone type the code in. A cancelled order shows as cancelled.
- **Invoice by email.** When an order is placed (COD) or paid online, the customer's confirmation email carries the invoice as an attached file (open it in a browser, Print / Save as PDF) plus links to view and verify it. In Admin → Orders there is an **Email invoice** button to send it again or to another address (needs `RESEND_KEY` and `MAIL_FROM`).
- Variables (optional): `BIZ_LEGAL` = legal name on invoices and the stamp (default `Vindhya Enterprises`), `BIZ_CITY` = city on the stamp (default: first part of `BIZ_ADDR`). Keep `GSTIN`, `HSN`, `GST_RATE`, `SELLER_STATE` set as before.
- To change the signature, replace `public/signature.png` and the string in `lib/sign.js` (PNG with transparent background, about 270 px wide).

## v14: Itraveda Wallet, referral, secret coupon, expenses, shipping, address rules
**Run `migrate_v11.sql` before deploying** (after `migrate_v10.sql`; new database: schema, v2…v10, seed, then v11):
`npx wrangler d1 execute itraveda-db --remote --file=migrate_v11.sql`
- **Itraveda Wallet.** Every new account gets ₹100 that expires in 3 months. An order can use up to 50% of the customer's wallet balance (never more than the order total after the coupon); coupon + wallet never take off more than ₹500 per order. Cancelled or expired orders give the wallet money back. Each credit has its own expiry and the one expiring first is used first. Admin → Wallet: add/remove money, change a credit's expiry, pause a customer's wallet, see history, set or regenerate referral codes.
- **Referral.** Each customer gets a code (first 4 letters of the first name + 100, e.g. RAHU100; a taken code changes its last letter). A friend enters it at signup (or opens `/account?ref=CODE`): friend and referrer each get ₹100. The friend gets ₹100 in total, never signup bonus + referral. A code can be used once per new account; a person can earn at most 10 rewards; only 3 bonus accounts per internet connection per day. Admin → Settings can switch "pay the referrer after the friend's first order" (safer against fake accounts).
- **Coupons.** `NEW10`: 10% off, max ₹500, only for a signed-in customer with no earlier order, once per customer, together with wallet. `ITRAVEDA25` (25% off, max ₹500) is **secret**: it works only for accounts you add in Admin → Coupons → Accounts; everyone else sees "not valid". Coupons now have: new-customer-only, once-per-customer, max ₹ off, secret, delete.
- **Settings** (Admin → Settings): wallet and referral rules, social media links (footer), Shiprocket pickup name and parcel size, which couriers appear.
- **Expenses** (Admin → Expenses): add cost rows (making, packing, shipping, marketing, coupon cost…), set each product's making cost in Products → Edit, see sales, profit, coupon and wallet cost. "Share with partners" makes a read-only link `/share/expenses/<token>` and a Google Sheets formula `=IMPORTDATA("…?csv=1")`: paste it in a Google Sheet in your Gmail account and share that sheet from Google. "Make a new link" or "Turn sharing off" stops the old link.
- **Products** (Admin → Products): several photos per product with add / remove / move / main photo, resize and quality choice before upload, making cost, display order (▲ ▼), copy as a new size, delete.
- **Admin account**: change password (My account) and "Forgot password?" on the sign-in page (needs the email setup).
- **Address rules.** Checkout asks for name, mobile, email, pin code, city, state, house/street and area as separate boxes (the same fields Shiprocket needs). Rules: real-looking name, 10-digit Indian mobile (not 9999999999, 1234567890 …), pin must exist and match the state (India Post directory; skipped quietly if it is unreachable), address not junk. The pin fills city and state.
- **Shipping and tracking.** Admin → Orders → Shipping & tracking: courier (Shiprocket, India Post, Delhivery, DTDC, Blue Dart, Other), AWB, link, status note, "Save & mark shipped". The customer sees courier, number, link and live scans on the order page and in My Account.
  **Shiprocket:** add `SR_EMAIL` and `SR_PASSWORD` (a Shiprocket **API user**) in Cloudflare Pages → Variables, set the pickup location name in Settings, then "Send to Shiprocket" creates the order with every field filled from the checkout, assigns a courier + AWB; "Request pickup" and "Get label" are there too. For automatic status updates add `SR_WEBHOOK_TOKEN` and give Shiprocket the URL `https://yourdomain/api/sr-webhook` with header `x-api-key`. The Shiprocket calls follow its public API but could only be tested against a stand-in, so place one real test order first.

## v13: price list, sizes, MRP, coupon, mobile
**Run `migrate_v10.sql` before deploying** (after `migrate_v9.sql`; new database: schema, v2…v9, `products_seed.sql`, then v10):
`npx wrangler d1 execute itraveda-db --remote --file=migrate_v10.sql`
- **61 products from the price list**: 9 natural attars × 3 / 6 / 12 ml, 5 Sankalp (Ved Mantra) attars × 6 / 12 ml, 10 perfumes × 50 / 100 ml, plus Gulab Jal, Diffuser, Camphor, Car Fragrance Cone. One card per fragrance; the product page has size buttons showing each size's price, MRP and % off.
- **MRP**: new `mrp` column (struck-through price, % off badge). Selling price = `price`. Admin → Products has MRP, price and stock editable right in the table.
- **Coupons**: the ₹100 coupon `ITRA100` was removed in v16 (run `migrate_v12.sql`). Coupons can be a fixed rupee amount or a percentage. To advertise a public coupon in the top bar, product pages and cart again, set `SITE.coupon` in `lib/site.js`.
- Old addresses (`/product/khus-traditional-itr` …) redirect to the new pages. Category "Pooja & Gifts" is now "Pooja & Home". Coastal Reign, Khushboo lamp/pouch, gift box and Bhimseni are switched off (not in the list).
- **Set real stock** for every size in Admin: new and empty rows start at 50.
- **Check before going live:** "Creed Virgin" resembles a well-known brand name (trademark risk); Creed Virgin, Pramodvan and Kumkum have no scent family or notes because none was given; descriptions are neutral and contain no claims.
- **Mobile**: sticky Add to cart bar on product pages, swipe rails on the home page, scrollable filter chips, 44 px tap targets, full-screen cart, foldable order summary with the total on the Place order button, round WhatsApp button, faster first paint (no hidden-until-JS content on phones).

## What changed in the earlier version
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
   then `migrate_v2.sql` … `migrate_v9.sql` (in order), and `products_seed.sql` (same command, different file).  
   **Existing database already on v7:** run `migrate_v8.sql` then `migrate_v9.sql` (before deploying this version). **Existing database on v6:** run `migrate_v7.sql`, `migrate_v8.sql`, `migrate_v9.sql`. If you already ran `migrate_v8.sql`, run only `migrate_v9.sql`. **Existing database from the old site:** run `migrate_v6.sql`, then `migrate_v7.sql`. It adds the new tables and converts the old Hindi categories and descriptions to English.
4. Push to GitHub. Cloudflare → Workers & Pages → Create → Pages → connect the repo. Build command empty, output directory `public`.
5. Pages → Settings → Bindings: D1 `DB` = itraveda-db.
6. Pages → Settings → Variables and Secrets:

| Name | Purpose |
|---|---|
| `JWT_SECRET` | long random string (required) |
| `ADMIN_EMAIL` | your email; also receives order and contact emails |
| `ADMIN_RESET_KEY` | optional: 16+ random characters, lets you reset the admin password without email (admin sign-in page -> Forgot password? -> Use recovery key) |
| `SITE_URL` | `https://yourdomain.com` (used in emails, sitemap, SEO) |
| `RESEND_KEY`, `MAIL_FROM` | email, e.g. `Itraveda <orders@yourdomain.com>` (resend.com, verify your domain) |
| `RZP_KEY`, `RZP_SECRET`, `RZP_WEBHOOK_SECRET` | Razorpay |
| `CF_ID`, `CF_SECRET`, `CF_ENV` | Cashfree (`CF_ENV=sandbox` for testing) |
| `BIZ_NAME`, `BIZ_ADDR`, `GSTIN`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `WHATSAPP` | shown on invoices, contact page and footer (WhatsApp as `919XXXXXXXXX`) |
| `GST_RATE`, `HSN`, `SELLER_STATE` | invoice tax breakup (confirm with your CA) |
| `SUPPORT_HOURS` | e.g. `10 am – 7 pm, Mon–Sat`; shown in the product-page trust block |
| `GA_ID`, `PIXEL_ID` | Google Analytics 4, Meta Pixel (optional) |
| `TURNSTILE_SITEKEY`, `TURNSTILE_SECRET` | spam protection (optional; set both or neither) |

7. Domain: Pages → Custom domains.
8. **Making yourself admin:** set `RESEND_KEY` and `MAIL_FROM`, open `/account`, create an account with exactly the `ADMIN_EMAIL` address and confirm the code. Then sign in at `/admin.html`.  
   Without email set up, no account can become admin automatically. Create the account, then run:  
   `npx wrangler d1 execute itraveda-db --remote --command="update users set role='admin' where email='you@example.com'"`
9. **Photo upload (optional):** create an R2 bucket `itraveda-img`, uncomment the 3 R2 lines in `wrangler.toml`, and add the binding `R2` in Pages → Bindings.
10. **Razorpay webhook:** Dashboard → Webhooks → `https://yourdomain.com/api/rzp-webhook`, event `payment.captured`, same secret as `RZP_WEBHOOK_SECRET`.

Local test: copy `.dev.vars.example` to `.dev.vars`, then `npm run dev`.

## v10: conversion features
- **Online-payment discount:** `SITE.prepaid` in `lib/site.js` (`flat: 30` rupees, or set `pct: 3` for a percentage; both 0 = off). It applies to Razorpay/Cashfree orders only, after any coupon. The server calculates it again when the order is placed. Free shipping is judged before this discount.
- **Notes, scent, when-to-wear, Hindi name:** new fields in Admin → Products. Cards and product pages show only what is filled in. Notes are empty on purpose: fill them only from your manufacturer or batch sheet.
- **Gift box & pouch:** `migrate_v7.sql` adds a hidden product "Gift box & pouch" (price 0). Set its real price in Admin and the add-on appears in the cart and on product pages.
- **Ad tracking:** the browser saves `utm_*`, `campaign_id`, `ad_id`, `fbclid` from the ad link (30 days) and sends them with the order. Admin → Orders shows the source, and the orders CSV has the columns. Meta Pixel now sends ViewContent, AddToCart, InitiateCheckout and Purchase (Purchase fires on the order page for COD and online orders, once per order).

## Admin and invoice (redesigned)
- **Admin** (`/admin.html`): sidebar with Dashboard, Orders, Products, Coupons, Reviews, Messages, Subscribers. Orders can be searched and filtered, opened for details, marked shipped with a tracking number, and exported. Products open in an edit window with quick Live on/off switches. No new setup needed.
- **Invoice** (`/invoice/<order ref>`): A4 print layout with GSTIN, amount in words, tax breakup (CGST/SGST or IGST), payment status, and the online-payment discount line. Shows HSN only if the `HSN` variable is set. The "confirm GST with your CA" reminder is no longer printed on the customer's copy: please still confirm `GST_RATE`, `HSN` and `SELLER_STATE` with your CA.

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

## v12: audit fixes and account upgrades
- **Fixed:** a coupon's max-use limit could be exceeded by simultaneous orders; it is now claimed atomically and released again if the order fails, expires or is cancelled in Admin.
- **Fixed:** changing or resetting a password now signs out every other device (old sign-in tokens stop working). The role is also read fresh from the database on every request.
- **Fixed:** the coupon checker had no rate limit (codes could be guessed); old Hindi static pages (`/account.html`, `/reset.html`, `/privacy.html` …) that still pointed to removed endpoints and outdated policy text are removed and redirect to the live pages (`public/_redirects`).
- **Fixed:** Cashfree guest email used a wrong domain; it now uses your own domain. Expired rate-limit and OTP rows are cleaned up automatically.
- **New, My account:** customers can edit name, gender and date of birth, and change their password (current password required).
- **New, Admin → Customers:** name, email, gender, date of birth, orders and total spent, search, a "Birthday this month" filter (use it for birthday offers) and CSV export.
- **Headers:** HSTS added; CSS/JS cached for a week (the `?v=` number in `lib/layout.js` busts the cache).
- Needs `migrate_v9.sql`. Until it is run the site still works, but password changes will not sign out other devices and the sign-up date is not saved.

## v11: account emails, gender and date of birth
- **Sign-up** now asks for full name, email, gender (Male / Female / Other), date of birth (13+ years; change the `13` in `dobOk` in `functions/api/[[path]].js` if you want another minimum) and password, then a 6-digit email code. Needs `migrate_v8.sql` **before** you deploy, otherwise sign-up fails.
- **Emails sent:** sign-up code, password-reset code, welcome mail after sign-up, "password was changed" notice, order confirmation to the customer (items, address, COD or paid, delivery time, links to order and invoice), new-order mail to you, shipped mail with tracking. Designs are in `lib/mails.js`.
- If a signed-in customer leaves the email box empty at checkout, the confirmation goes to their account email.
- **Test:** `/account` → Create account → code arrives → Sign out → Sign in → Forgot password → code arrives → set new password → "password changed" mail arrives → place a COD order with your own email → confirmation arrives.
- **Mail not arriving?** Cloudflare → Pages → your project → Deployments → latest → Functions → Real-time logs. `mail failed 403` or `422` means the domain is not verified in Resend or `MAIL_FROM` uses a different domain. `mail failed 401` means a wrong `RESEND_KEY`. Resend's test sender `onboarding@resend.dev` only delivers to your own Resend account email, so use your verified domain for real customers.

---

# Additional setup guide (step by step)

Tip: after you add or change any variable in Cloudflare Pages, trigger a new deployment (Deployments → Retry deployment, or push any commit), otherwise the site keeps using the old values.

## A. Domain (GoDaddy → Cloudflare)
1. Cloudflare dashboard → Add a site → enter your domain → choose the Free plan.
2. Cloudflare shows two nameservers. In GoDaddy → My Products → your domain → DNS → Nameservers → Change → "I'll use my own nameservers" and paste both. Wait until Cloudflare says "Active" (minutes to a few hours).
3. Workers & Pages → your project → Custom domains → Set up a custom domain → enter `yourdomain.com` (and also `www.yourdomain.com`).
4. Add the variable `SITE_URL` = `https://yourdomain.com` (no trailing slash) and redeploy.

## B. Email: order emails, sign-up codes, password reset (Resend)
1. Create a free account at resend.com → Domains → Add Domain → enter `yourdomain.com`.
2. Resend shows DNS records (SPF, DKIM, optionally DMARC). Add each one in Cloudflare → DNS → Records exactly as shown (set proxy to "DNS only" for these). Click Verify in Resend.
3. Resend → API Keys → Create (permission "Sending access") → copy the key.
4. Pages variables: `RESEND_KEY` = the key, `MAIL_FROM` = `Itraveda <orders@yourdomain.com>`, `SUPPORT_EMAIL` = the address customers can write to.
5. Test: open `/account`, choose "Create account": a 6-digit code should arrive within a minute. Check spam the first time.
Until this is done, sign-up works without a code, nobody can become admin automatically, and password reset by email is disabled.

## C. Create your admin login
1. Set `ADMIN_EMAIL` = your email, and finish step B.
2. Open `/account` → Create account using exactly that email → enter the code. This account is now admin.
3. Open `/admin.html` and sign in. You will see orders, products, coupons, reviews, messages and exports.
If you cannot use email yet, create a normal account and run once:  
`npx wrangler d1 execute itraveda-db --remote --command="update users set role='admin' where email='you@example.com'"`

## D. Razorpay (UPI, cards, net banking)
1. Sign up at razorpay.com and complete KYC (PAN, bank account, business details, website with the policy pages live). Razorpay reviews your site, so fill the business variables (section J) and have the contact, shipping, refund, privacy and terms pages ready first.
2. While waiting, use **Test mode**: Dashboard → Account & Settings → API Keys → Generate Test Key. Set `RZP_KEY` (key id, starts `rzp_test_`) and `RZP_SECRET`.
3. Webhook: Dashboard → Account & Settings → Webhooks → Add. URL `https://yourdomain.com/api/rzp-webhook`, active event `payment.captured`, choose a secret, and put the same text in `RZP_WEBHOOK_SECRET`. The webhook confirms payments even if the customer closes the browser.
4. Test with Razorpay's test UPI/card details (shown in their docs). Check the order turns "paid" in Admin and an email arrives.
5. After activation: generate Live keys and replace `RZP_KEY` / `RZP_SECRET` (`rzp_live_…`), and create the webhook again in Live mode.
The Razorpay option appears at checkout only when both `RZP_KEY` and `RZP_SECRET` are set.

## E. Cashfree (optional second gateway)
1. Sign up at cashfree.com → complete KYC.
2. Developers → API Keys: copy App ID → `CF_ID`, Secret → `CF_SECRET`.
3. For testing use sandbox keys and set `CF_ENV` = `sandbox`. For live, use production keys and remove `CF_ENV` (or leave it empty).
4. Whitelist your domain in Cashfree if it asks (Developers → Whitelisted domains).
Skip this section if Razorpay is enough; the option simply won't show.

## F. Product photos (Cloudflare R2)
1. Cloudflare → R2 → Create bucket → name it exactly `itraveda-img` (R2 needs a payment method on file, but the free tier is generous).
2. In `wrangler.toml` remove the `#` from the 3 R2 lines and push to GitHub.
3. Pages → Settings → Bindings → Add → R2 bucket → variable name `R2` → bucket `itraveda-img`. Redeploy.
4. Admin → Products → choose a file in the upload box → the Photo URL fills in → Save product.
Photo tips: square, about 1000×1000 px, JPG/WebP, under 500 KB, plain light background. If you skip R2, paste a link to an image hosted elsewhere in the Photo URL box.

## G. Spam protection (Cloudflare Turnstile, optional)
1. Cloudflare → Turnstile → Add widget → add your domain → mode "Managed".
2. Copy the Site Key → `TURNSTILE_SITEKEY`, Secret Key → `TURNSTILE_SECRET`. Set both or neither.
3. Redeploy. Sign-up, login, order, review, contact and OTP requests are then checked automatically.

## H. Analytics and ads (optional)
- **Google Analytics 4:** analytics.google.com → create a property → Data stream → Web → copy the Measurement ID (`G-XXXXXXXXXX`) → `GA_ID`.
- **Meta Pixel:** Meta Events Manager → create a Pixel → copy the numeric ID → `PIXEL_ID`.
If you enable these, the privacy page already mentions analytics; mention any ads you run too.

## I. WhatsApp button
Set `WHATSAPP` = `919XXXXXXXXX` (country code 91 plus 10 digits, no plus sign). A green "Chat on WhatsApp" button appears on every page and on the contact page.

## J. Business details, invoices and GST
Set `BIZ_NAME`, `BIZ_ADDR`, `GSTIN`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`. These show on the contact page, footer and invoices.  
For the invoice tax breakup set `GST_RATE` (default 18), `HSN` and `SELLER_STATE` (for example `Uttar Pradesh`): same-state orders show CGST+SGST, other states show IGST. Confirm the rate, HSN code and whether you must charge GST at all with your CA.

## K. Add your real products
1. Admin → Products: open each seeded product with "Edit", set the real price, stock, photo and a good description, tick "Live on site", Save.
2. Sizes: create one product per size with the same `group` (for example `bela`) and a different `size` (`6 ml`, `12 ml`). Customers see one card and choose the size on the product page.
3. The perfumes and gift items from `products_seed.sql` start switched off at price 0; they appear only after you give them a price and turn them on.
4. Use plain descriptions. Do not claim cures, health benefits or wealth; the Sankalp pages already show a faith-based disclaimer.

## L. Coupons, reviews, orders (daily use)
- Coupons: Admin → Coupons (code, % off, minimum order, last date, max uses).
- Reviews appear only after you click Approve.
- Orders: change the status to "shipped" and add the tracking number. The customer gets a shipped email automatically. Cancelling an order puts the stock back.

## M. Google visibility
1. search.google.com/search-console → Add property → choose **URL prefix** → `https://yourdomain.com` → verify with the **HTML file** method. The file `google3713ec5272a81428.html` is already built in (`functions/google3713ec5272a81428.html.js`), so after deploying just open `https://yourdomain.com/google3713ec5272a81428.html` to confirm you see the verification text, then click Verify. Keep that file in place permanently, otherwise verification is lost. (Alternative: choose the Domain method and add the TXT record in Cloudflare DNS.)
2. Sitemaps → submit `https://yourdomain.com/sitemap.xml`.
3. Create a Google Business Profile for Itraveda, Lucknow if you have a shop address.

## N. Final test before you announce
1. Place a COD order → confirm the order page, the email, the Admin entry and the stock drop.
2. Place a Razorpay test-mode order → confirm status "paid" and the email.
3. Cancel one in Admin → stock returns.
4. Try on a phone: menu, search, cart, checkout.
5. Switch to live Razorpay keys, place one real small order, and refund it from the Razorpay dashboard.

## O. Updating the site later
Edit files, commit and push to GitHub: Cloudflare redeploys automatically. After changing `public/style.css` or `public/app.js`, increase `VER` in `lib/layout.js` (and the `?v=` in `public/admin.html`) so browsers fetch the new files. Prices, shipping fee and delivery days: edit `lib/site.js`. Take a D1 backup now and then:  
`npx wrangler d1 export itraveda-db --remote --output=backup.sql`

## v19 additions (eCommerce upgrades)
- Delivery date checker by pin code on product pages (uses processing/delivery days from `lib/site.js`, Sundays skipped).
- "Only N left" low-stock note, Share button, Recently viewed row.
- Back-in-stock email alerts: "Notify me" form on sold-out products; emails go out automatically when Admin restocks, or when stock returns from a cancelled or expired order. Table `stock_alerts` is created automatically (`migrate_v14.sql` is optional).
- Google Merchant Center feed at `/feed.xml` (add it as a scheduled fetch in Merchant Center; only products with a photo are listed).
- Product pages now include shipping details structured data; the site is marked up as `OnlineStore`.
- PWA manifest (`/manifest.webmanifest`) so the site can be added to the phone home screen.
- Admin dashboard shows Average order value and Repeat customers.

## v20: product photos and Sankalp Gift Set
- Photos for Makarand, Saurabhya, Suvaas and the gift set are in `public/products/`. Run `migrate_v15.sql` once (it sets the photos on both sizes and adds the gift set at ₹1,099, MRP ₹2,499; change the price any time in Admin). The photos then also appear in related products, cards, the feed and the sitemap.
- Admin now accepts photo paths starting with `/products/` as well as `/img/`.
- v21: new photos for Makarand and Chirantan (main photo + a second gallery photo each). Run `migrate_v16.sql` once after `migrate_v15.sql`.


## Update: speed + Home hero (v51)
- Run once after deploying: `npx wrangler d1 execute itraveda-db --remote --file=itraveda_all.sql` (adds the hero_pick table; safe to re-run).
- After editing src/: `npm i --no-save esbuild` then `node build.mjs`, then `npx wrangler pages deploy public`.
- Admin -> Home hero: choose hero products, order, showcase photo, reason line and number of slides (1-6).
- Fonts are self-hosted in public/fonts (no Google Fonts on the storefront).
- Photos re-encoded at WebP quality 78; unused .jpg copies and the spare chirantan-12ml-1..4 photos were removed.
