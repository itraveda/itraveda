CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,name TEXT,tagline TEXT,category TEXT,price INT,stock INT DEFAULT 50,img TEXT DEFAULT '',desc TEXT,active INT DEFAULT 1);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,pw TEXT,role TEXT DEFAULT 'user');
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,ref TEXT UNIQUE,user_id INT,name TEXT,phone TEXT,email TEXT,addr TEXT,items TEXT,ship INT,total INT,method TEXT,status TEXT,pay_id TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO products(slug,name,tagline,category,price,desc) VALUES
('makrand-sankalp-itr','Makrand','समृद्धि के संकल्प के साथ','संकल्प कलेक्शन',499,'Makrand संकल्प कलेक्शन का अभिमंत्रित इत्र है, जो समृद्धि के संकल्प के साथ शुभ काम से पहले लगाने के लिए बना है। लखनऊ से Itraveda की परंपरा।'),
('chirantan-sankalp-itr','Chirantan','उत्साह और नई शुरुआत के लिए','संकल्प कलेक्शन',499,'Chirantan संकल्प कलेक्शन का अभिमंत्रित इत्र है, उत्साह और नई शुरुआत के भाव के लिए।'),
('suvaas-sankalp-itr','Suvaas','शुद्धता और ताज़गी का एहसास','संकल्प कलेक्शन',499,'Suvaas संकल्प कलेक्शन का अभिमंत्रित इत्र है, शुद्धता और ताज़गी के एहसास के लिए।'),
('saurabhya-sankalp-itr','Saurabhya','घर में प्रेम की भावना के लिए','संकल्प कलेक्शन',499,'Saurabhya संकल्प कलेक्शन का अभिमंत्रित इत्र है, घर में प्रेम और अपनेपन की भावना के लिए।'),
('gandharaja-sankalp-itr','Gandharaja','ध्यान और सुकून के पल के लिए','संकल्प कलेक्शन',499,'Gandharaja संकल्प कलेक्शन का अभिमंत्रित इत्र है, ध्यान और सुकून के पलों के लिए।'),
('bela-traditional-itr','Bela','बेला के फूल की पारंपरिक खुशबू','पारंपरिक इत्र',349,'बेला फूल की पारंपरिक इत्र खुशबू, 6 ml और 12 ml में। दिन में और पूजा के समय लगाने के लिए।'),
('chameli-traditional-itr','Chameli','चमेली की मीठी पारंपरिक खुशबू','पारंपरिक इत्र',349,'चमेली फूल की पारंपरिक इत्र खुशबू, त्योहार और शुभ मौकों के लिए।'),
('khus-traditional-itr','Khus','खस की ठंडी, मिट्टी जैसी खुशबू','पारंपरिक इत्र',349,'खस की ठंडी और मिट्टी जैसी पारंपरिक इत्र खुशबू, गर्मी के दिनों के लिए।');
