CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,name TEXT,tagline TEXT,category TEXT,price INT,stock INT DEFAULT 50,img TEXT DEFAULT '',desc TEXT,active INT DEFAULT 1);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,pw TEXT,role TEXT DEFAULT 'user');
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,ref TEXT UNIQUE,user_id INT,name TEXT,phone TEXT,email TEXT,addr TEXT,items TEXT,ship INT,total INT,method TEXT,status TEXT,pay_id TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO products(slug,name,tagline,category,price,desc) VALUES
('makrand-sankalp-itr','Makrand','For a resolve of prosperity','Sankalp Collection',499,'Makrand is a consecrated attar from the Sankalp Collection, made to be worn before an auspicious task with an intention of prosperity. From Itraveda, Lucknow.'),
('chirantan-sankalp-itr','Chirantan','For enthusiasm and fresh beginnings','Sankalp Collection',499,'Chirantan is a consecrated attar from the Sankalp Collection, made for an intention of enthusiasm and new beginnings.'),
('suvaas-sankalp-itr','Suvaas','A feeling of purity and freshness','Sankalp Collection',499,'Suvaas is a consecrated attar from the Sankalp Collection, made for an intention of purity and freshness.'),
('saurabhya-sankalp-itr','Saurabhya','For love and warmth at home','Sankalp Collection',499,'Saurabhya is a consecrated attar from the Sankalp Collection, made for an intention of love and belonging at home.'),
('gandharaja-sankalp-itr','Gandharaja','For moments of calm and meditation','Sankalp Collection',499,'Gandharaja is a consecrated attar from the Sankalp Collection, made for an intention of calm and meditation.'),
('bela-traditional-itr','Bela','The traditional scent of the bela flower','Traditional Attar',349,'A traditional attar of the bela flower, in 6 ml and 12 ml. Lovely for daytime and for prayer.'),
('chameli-traditional-itr','Chameli','The sweet traditional scent of jasmine','Traditional Attar',349,'A traditional jasmine (chameli) attar, for festivals and auspicious occasions.'),
('khus-traditional-itr','Khus','Cool, earthy vetiver','Traditional Attar',349,'A traditional khus (vetiver) attar with a cool, earthy scent, made for the summer months.');
