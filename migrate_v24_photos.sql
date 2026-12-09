-- v24: photos for Camphor, Gandharaja 6 ml, Creed Virgin (50 ml, 100 ml), Chirantan 12 ml and Chameli 6 ml.
-- The first photo of each list is the main photo; the rest form the product-page gallery. Photos are in public/products/.
-- Run ONCE after deploying. Safe to run again.
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v24_photos.sql
UPDATE products SET img='/products/camphor-1.webp', images='["/products/camphor-1.webp","/products/camphor-2.webp","/products/camphor-3.webp"]' WHERE slug='camphor';
UPDATE products SET img='/products/gandharaja-6ml-1.webp', images='["/products/gandharaja-6ml-1.webp"]' WHERE slug='gandharaja-6ml-sankalp-attar';
UPDATE products SET img='/products/creed-virgin-100ml-1.webp', images='["/products/creed-virgin-100ml-1.webp","/products/creed-virgin-100ml-2.webp"]' WHERE slug='creed-virgin-perfume-100ml';
UPDATE products SET img='/products/creed-virgin-50ml-1.webp', images='["/products/creed-virgin-50ml-1.webp","/products/creed-virgin-50ml-2.webp"]' WHERE slug='creed-virgin-perfume-50ml';
UPDATE products SET img='/products/chirantan-12ml-1.webp', images='["/products/chirantan-12ml-1.webp","/products/chirantan-12ml-2.webp","/products/chirantan-12ml-3.webp","/products/chirantan-12ml-4.webp"]' WHERE slug='chirantan-12ml-sankalp-attar';
UPDATE products SET img='/products/chameli-6ml-1.webp', images='["/products/chameli-6ml-1.webp","/products/chameli-6ml-2.webp","/products/chameli-6ml-3.webp","/products/chameli-6ml-4.webp","/products/chameli-6ml-5.webp","/products/chameli-6ml-6.webp"]' WHERE slug='chameli-6ml-attar';
