-- v25: photos for Chameli 3 ml.
-- The first photo is the main photo; the rest form the product-page gallery. Photos are in public/products/.
-- Run ONCE after deploying. Safe to run again.
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v25_photos.sql
UPDATE products SET img='/products/chameli-3ml-1.webp', images='["/products/chameli-3ml-1.webp","/products/chameli-3ml-2.webp","/products/chameli-3ml-3.webp","/products/chameli-3ml-4.webp","/products/chameli-3ml-5.webp"]' WHERE slug='chameli-3ml-attar';
