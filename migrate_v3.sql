ALTER TABLE products ADD COLUMN grp TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN size TEXT DEFAULT '';
UPDATE products SET grp='bela',size='6 ml' WHERE slug='bela-traditional-itr';
INSERT OR IGNORE INTO products(slug,name,tagline,category,price,desc,grp,size) VALUES('bela-12ml-traditional-itr','Bela','बेला के फूल की पारंपरिक खुशबू','पारंपरिक इत्र',599,'बेला फूल की पारंपरिक इत्र खुशबू, 12 ml में। दिन में और पूजा के समय लगाने के लिए।','bela','12 ml');
