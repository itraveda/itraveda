ALTER TABLE products ADD COLUMN grp TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN size TEXT DEFAULT '';
UPDATE products SET grp='bela',size='6 ml' WHERE slug='bela-traditional-itr';
INSERT OR IGNORE INTO products(slug,name,tagline,category,price,desc,grp,size) VALUES('bela-12ml-traditional-itr','Bela','The traditional scent of the bela flower','Traditional Attar',599,'A traditional attar of the bela flower, in 12 ml. Lovely for daytime and for prayer.','bela','12 ml');
