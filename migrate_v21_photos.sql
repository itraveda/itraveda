-- v21: photos for Gulab Jal and Car Fragrance Cone. (The Diffuser lamp photos moved to migrate_v22_lamp_varieties.sql.) The first photo of each list is the main photo; the rest form the product-page gallery.
-- Photos are in public/products/. Run ONCE after deploying (safe to run again, also if you already ran an earlier v21).
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v21_photos.sql
UPDATE products SET img='/products/gulab-jal-1.webp', images='["/products/gulab-jal-1.webp","/products/gulab-jal-2.webp"]' WHERE slug='gulab-jal';
UPDATE products SET img='/products/car-fragrance-cone-1.webp', images='["/products/car-fragrance-cone-1.webp","/products/car-fragrance-cone-2.webp","/products/car-fragrance-cone-3.webp"]' WHERE slug='car-fragrance-cone';
