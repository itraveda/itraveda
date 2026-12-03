-- v7: product notes / intention / scent / Hindi name, online-payment discount, ad (UTM) tracking, gift add-on.
-- Run ONCE on the existing database BEFORE deploying this version:
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v7.sql
ALTER TABLE products ADD COLUMN name_hi TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN notes TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN intent TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN scent TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN prepaid_off INT DEFAULT 0;
ALTER TABLE orders ADD COLUMN utm TEXT DEFAULT '';

-- Gift add-on shown in the cart and on product pages. Price 0 = hidden. Set the real price in Admin to switch it on.
INSERT OR IGNORE INTO products(slug,name,tagline,category,price,stock,desc,active) VALUES
('gift-wrap-addon','Gift box & pouch','Add a gift box and pouch to your order','Pooja & Gifts',0,500,'A gift box and pouch added to your order, ready to give.',1);

-- Hindi names (plain transliterations).
UPDATE products SET name_hi='मकरंद' WHERE slug='makrand-sankalp-itr';
UPDATE products SET name_hi='चिरंतन' WHERE slug='chirantan-sankalp-itr';
UPDATE products SET name_hi='सुवास' WHERE slug='suvaas-sankalp-itr';
UPDATE products SET name_hi='सौरभ्य' WHERE slug='saurabhya-sankalp-itr';
UPDATE products SET name_hi='गंधराज' WHERE slug='gandharaja-sankalp-itr';
UPDATE products SET name_hi='बेला' WHERE slug IN ('bela-traditional-itr','bela-12ml-traditional-itr');
UPDATE products SET name_hi='चमेली' WHERE slug='chameli-traditional-itr';
UPDATE products SET name_hi='खस' WHERE slug='khus-traditional-itr';
UPDATE products SET name_hi='श्रीखंड' WHERE slug='shrikhand-traditional-itr';
UPDATE products SET name_hi='तरुणी' WHERE slug='taruni-traditional-itr';

-- Scent family, only where the existing product text already says it.
UPDATE products SET scent='Floral' WHERE slug IN ('bela-traditional-itr','bela-12ml-traditional-itr','chameli-traditional-itr','taruni-traditional-itr');
UPDATE products SET scent='Earthy' WHERE slug='khus-traditional-itr';
UPDATE products SET scent='Woody' WHERE slug='shrikhand-traditional-itr';
UPDATE products SET scent='Oud' WHERE slug IN ('black-oudh-perfume-50ml','kashmiri-oudh-perfume-50ml','white-oudh-perfume-50ml');
UPDATE products SET scent='Fresh' WHERE slug IN ('urban-king-perfume-50ml','coastal-reign-perfume-50ml','beyond-aura-perfume-50ml');

-- "When to wear" lines for Sankalp, taken from the existing descriptions (intention only, no promised result).
UPDATE products SET intent='Wear it before an auspicious task, with an intention of prosperity.' WHERE slug='makrand-sankalp-itr';
UPDATE products SET intent='Wear it when starting something new, with an intention of enthusiasm.' WHERE slug='chirantan-sankalp-itr';
UPDATE products SET intent='Wear it for a feeling of purity and freshness.' WHERE slug='suvaas-sankalp-itr';
UPDATE products SET intent='Wear it at home, with an intention of love and warmth.' WHERE slug='saurabhya-sankalp-itr';
UPDATE products SET intent='Wear it for moments of calm and meditation.' WHERE slug='gandharaja-sankalp-itr';
-- Notes are left empty on purpose: fill them in Admin only from your manufacturer / batch sheet.
