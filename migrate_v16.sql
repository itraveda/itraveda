-- v16: new photos for Makarand and Chirantan(a) (both sizes). Each gets a main photo plus a second one in the product-page gallery.
-- Photos are in public/products/. Run ONCE after deploying (new database: after migrate_v15.sql). Safe to run again.
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v16.sql
UPDATE products SET img='/products/makarand-1.webp',   images='["/products/makarand-1.webp","/products/makarand-2.webp"]'     WHERE grp='makarand'   AND category='Sankalp Collection';
UPDATE products SET img='/products/chirantana-1.webp', images='["/products/chirantana-1.webp","/products/chirantana-2.webp"]' WHERE grp='chirantan'  AND category='Sankalp Collection';
-- the wooden box in these photos is not included with single bottles (same note as v15)
UPDATE products SET "desc"="desc" || ' The wooden box shown in the photo is not included; it comes only with the Sankalp Gift Set.' WHERE grp='chirantan' AND category='Sankalp Collection' AND "desc" NOT LIKE '%not included; it comes only with%';
