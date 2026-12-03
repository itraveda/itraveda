-- v6: new tables (OTP, rate limits, newsletter, contact messages), payment reference column,
-- and conversion of the old Hindi catalogue text/categories to English. Safe to run once on an existing database.
CREATE TABLE IF NOT EXISTS otps(email TEXT,purpose TEXT,hash TEXT,exp INT,tries INT DEFAULT 0,PRIMARY KEY(email,purpose));
CREATE TABLE IF NOT EXISTS rl(k TEXT PRIMARY KEY,n INT,exp INT);
CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,name TEXT,email TEXT,phone TEXT,message TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
ALTER TABLE orders ADD COLUMN pay_ref TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status,created);
CREATE INDEX IF NOT EXISTS idx_products_cat ON products(active,category);
CREATE INDEX IF NOT EXISTS idx_reviews_prod ON reviews(product_id,approved);

UPDATE products SET category='Sankalp Collection' WHERE category='संकल्प कलेक्शन';
UPDATE products SET category='Traditional Attar' WHERE category='पारंपरिक इत्र';
UPDATE products SET category='Perfumes' WHERE category='परफ्यूम';
UPDATE products SET category='Pooja & Gifts' WHERE category='पूजा, घर और गिफ्ट';

UPDATE products SET tagline='For a resolve of prosperity',"desc"='Makrand is a consecrated attar from the Sankalp Collection, made to be worn before an auspicious task with an intention of prosperity. From Itraveda, Lucknow.' WHERE slug='makrand-sankalp-itr';
UPDATE products SET tagline='For enthusiasm and fresh beginnings',"desc"='Chirantan is a consecrated attar from the Sankalp Collection, made for an intention of enthusiasm and new beginnings.' WHERE slug='chirantan-sankalp-itr';
UPDATE products SET tagline='A feeling of purity and freshness',"desc"='Suvaas is a consecrated attar from the Sankalp Collection, made for an intention of purity and freshness.' WHERE slug='suvaas-sankalp-itr';
UPDATE products SET tagline='For love and warmth at home',"desc"='Saurabhya is a consecrated attar from the Sankalp Collection, made for an intention of love and belonging at home.' WHERE slug='saurabhya-sankalp-itr';
UPDATE products SET tagline='For moments of calm and meditation',"desc"='Gandharaja is a consecrated attar from the Sankalp Collection, made for an intention of calm and meditation.' WHERE slug='gandharaja-sankalp-itr';
UPDATE products SET tagline='The traditional scent of the bela flower',"desc"='A traditional attar of the bela flower, in 6 ml and 12 ml. Lovely for daytime and for prayer.' WHERE slug IN ('bela-traditional-itr','bela-12ml-traditional-itr');
UPDATE products SET tagline='The sweet traditional scent of jasmine',"desc"='A traditional jasmine (chameli) attar, for festivals and auspicious occasions.' WHERE slug='chameli-traditional-itr';
UPDATE products SET tagline='Cool, earthy vetiver',"desc"='A traditional khus (vetiver) attar with a cool, earthy scent, made for the summer months.' WHERE slug='khus-traditional-itr';

UPDATE products SET tagline='Fresh, light fragrance',"desc"=name||' is a fresh, light perfume for daytime, office and summer. From Itraveda, Lucknow.' WHERE slug IN ('urban-king-perfume-50ml','coastal-reign-perfume-50ml','beyond-aura-perfume-50ml');
UPDATE products SET tagline='Deep, rich oud',"desc"=name||' is a deep, rich oud perfume for weddings and festivals. From Itraveda, Lucknow.' WHERE slug IN ('black-oudh-perfume-50ml','kashmiri-oudh-perfume-50ml','white-oudh-perfume-50ml');
UPDATE products SET tagline='Bold, powerful fragrance',"desc"=name||' is a bold perfume for evenings, parties and winter. From Itraveda, Lucknow.' WHERE slug IN ('the-monarch-perfume-50ml','royal-beast-perfume-50ml','black-crown-perfume-50ml');
UPDATE products SET tagline='Soft, easy fragrance',"desc"='Vellure is a soft perfume for everyday wear. From Itraveda, Lucknow.' WHERE slug='vellure-perfume-50ml';
UPDATE products SET tagline='Bhimseni camphor',"desc"='Bhimseni camphor for daily pooja and aarti. From Itraveda, Lucknow.' WHERE slug='bhimseni-kapoor-gift';
UPDATE products SET tagline='Fragrance lamp',"desc"='A fragrance lamp that scents and decorates your home. From Itraveda, Lucknow.' WHERE slug='khushboo-lamp-gift';
UPDATE products SET tagline='Hanging fragrance pouch',"desc"='A hanging fragrance pouch for wardrobes and rooms. From Itraveda, Lucknow.' WHERE slug='khushboo-pouch-gift';
UPDATE products SET tagline='Wooden gift box with 3 attars',"desc"='A wooden gift box with three attars, for weddings and corporate gifting. From Itraveda, Lucknow.' WHERE slug='itr-gift-box-gift';
UPDATE products SET tagline='Traditional sandalwood',"desc"='A traditional shrikhand (sandalwood) attar, in 6 ml and 12 ml.' WHERE slug='shrikhand-traditional-itr';
UPDATE products SET tagline='A traditional floral attar',"desc"='Taruni is a traditional floral attar, in 6 ml and 12 ml.' WHERE slug='taruni-traditional-itr';
