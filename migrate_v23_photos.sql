-- v23: photos for Kumkum 3 ml, Khas 3 ml and 6 ml, Kashmiri Oudh 100 ml (new) and 50 ml (1 added), Vellure 50 ml (1 added).
-- The first photo of each list is the main photo; the rest form the product-page gallery. Photos are in public/products/.
-- Run ONCE after deploying. Safe to run again.
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v23_photos.sql
UPDATE products SET img='/products/kumkum-3ml-1.webp', images='["/products/kumkum-3ml-1.webp","/products/kumkum-3ml-2.webp","/products/kumkum-3ml-3.webp","/products/kumkum-3ml-4.webp","/products/kumkum-3ml-5.webp"]' WHERE slug='kumkum-3ml-attar';
UPDATE products SET img='/products/khas-3ml-1.webp', images='["/products/khas-3ml-1.webp","/products/khas-3ml-2.webp","/products/khas-3ml-3.webp","/products/khas-3ml-4.webp","/products/khas-3ml-5.webp"]' WHERE slug='khas-3ml-attar';
UPDATE products SET img='/products/khas-6ml-1.webp', images='["/products/khas-6ml-1.webp","/products/khas-6ml-2.webp","/products/khas-6ml-3.webp","/products/khas-6ml-4.webp","/products/khas-6ml-5.webp"]' WHERE slug='khas-6ml-attar';
UPDATE products SET img='/products/kashmiri-oudh-100ml-1.webp', images='["/products/kashmiri-oudh-100ml-1.webp","/products/kashmiri-oudh-100ml-2.webp"]' WHERE slug='kashmiri-oudh-perfume-100ml';
UPDATE products SET img='/products/kashmiri-oudh-50ml-1.webp', images='["/products/kashmiri-oudh-50ml-1.webp","/products/kashmiri-oudh-50ml-2.webp"]' WHERE slug='kashmiri-oudh-perfume-50ml';
UPDATE products SET img='/products/vellure-50ml-1.webp', images='["/products/vellure-50ml-1.webp","/products/vellure-50ml-2.webp","/products/vellure-50ml-3.webp","/products/vellure-50ml-4.webp","/products/vellure-50ml-5.webp","/products/vellure-50ml-6.webp","/products/vellure-50ml-7.webp","/products/vellure-50ml-8.webp","/products/vellure-50ml-9.webp"]' WHERE slug='vellure-perfume-50ml';
