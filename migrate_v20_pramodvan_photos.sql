-- v20: photos for Pramodvan 3 ml and 6 ml. The first photo of each list is the main photo; the rest form the product-page gallery.
-- Photos are in public/products/. Run ONCE after deploying. Safe to run again.
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v20_pramodvan_photos.sql
UPDATE products SET img='/products/pramodvan-6ml-1.webp', images='["/products/pramodvan-6ml-1.webp","/products/pramodvan-6ml-2.webp","/products/pramodvan-6ml-3.webp","/products/pramodvan-6ml-4.webp","/products/pramodvan-6ml-5.webp"]' WHERE slug='pramodvan-6ml-attar';
UPDATE products SET img='/products/pramodvan-3ml-1.webp', images='["/products/pramodvan-3ml-1.webp","/products/pramodvan-3ml-2.webp","/products/pramodvan-3ml-3.webp","/products/pramodvan-3ml-4.webp","/products/pramodvan-3ml-5.webp"]' WHERE slug='pramodvan-3ml-attar';
