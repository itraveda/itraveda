-- v11: Itraveda Wallet (signup bonus, referral), NEW10 + secret ITRAVEDA25 coupons, settings (social links, wallet rules,
-- shipping), expense sheet, product gallery / cost / order, split delivery address, carriers and tracking.
-- Run ONCE on the existing database BEFORE deploying this version (after migrate_v10.sql):
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v11.sql
-- New database: schema.sql, migrate_v2 ... migrate_v10, products_seed.sql, then this file.

-- users: referral code, who referred them, wallet freeze switch, signup IP (hashed), phone
ALTER TABLE users ADD COLUMN ref_code TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN referred_by INT DEFAULT 0;
ALTER TABLE users ADD COLUMN wallet_off INT DEFAULT 0;
ALTER TABLE users ADD COLUMN sip TEXT DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_refcode ON users(ref_code) WHERE ref_code!='';

-- wallet: every credit is a "lot" with its own expiry; spending uses the lot that expires first.
CREATE TABLE IF NOT EXISTS wallet_lots(id INTEGER PRIMARY KEY, user_id INT, amount INT, left INT, kind TEXT, note TEXT DEFAULT '', exp TEXT DEFAULT '', created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_lots_user ON wallet_lots(user_id,left);
-- wallet history (credits, spends, refunds, admin changes); delta is + or -
CREATE TABLE IF NOT EXISTS wallet_tx(id INTEGER PRIMARY KEY, user_id INT, delta INT, kind TEXT, note TEXT DEFAULT '', order_id INT DEFAULT 0, admin_id INT DEFAULT 0, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_wtx_user ON wallet_tx(user_id,id);
-- one reward per (user, reason) so a signup bonus or referral reward can never be paid twice
CREATE TABLE IF NOT EXISTS wallet_once(user_id INT, reason TEXT, PRIMARY KEY(user_id,reason));

-- settings edited in Admin -> Settings (key / value)
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT DEFAULT '');

-- coupons: new-customer only, uses per customer, maximum rupees off, secret (only for accounts you grant)
ALTER TABLE coupons ADD COLUMN newonly INT DEFAULT 0;
ALTER TABLE coupons ADD COLUMN peruser INT DEFAULT 0;
ALTER TABLE coupons ADD COLUMN maxoff INT DEFAULT 0;
ALTER TABLE coupons ADD COLUMN private INT DEFAULT 0;
CREATE TABLE IF NOT EXISTS coupon_grants(code TEXT, user_id INT, created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(code,user_id));
CREATE TABLE IF NOT EXISTS coupon_uses(code TEXT, user_id INT, order_id INT, PRIMARY KEY(code,user_id,order_id));
CREATE INDEX IF NOT EXISTS idx_cuses_order ON coupon_uses(order_id);

INSERT INTO coupons(code,pct,flat,min,active,newonly,peruser,maxoff,private) VALUES('NEW10',10,0,0,1,1,1,500,0)
  ON CONFLICT(code) DO UPDATE SET pct=10,flat=0,newonly=1,peruser=1,maxoff=500,private=0;
-- Secret: never shown on the site. Only accounts you add in Admin -> Coupons -> ITRAVEDA25 can use it. 25% off, max Rs 500.
INSERT INTO coupons(code,pct,flat,min,active,newonly,peruser,maxoff,private) VALUES('ITRAVEDA25',25,0,0,1,0,0,500,1)
  ON CONFLICT(code) DO UPDATE SET pct=25,flat=0,maxoff=500,private=1;

-- orders: wallet used, split address (same fields Shiprocket asks for), carrier and tracking
ALTER TABLE orders ADD COLUMN wallet_used INT DEFAULT 0;
ALTER TABLE orders ADD COLUMN wallet_take TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN addr1 TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN addr2 TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN city TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN pin TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN carrier TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN track_url TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN ship_status TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN sr_order_id TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN sr_shipment_id TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN label_url TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_orders_track ON orders(track);

-- products: photo gallery (JSON list of URLs, first = main), making cost, display order
ALTER TABLE products ADD COLUMN images TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN cost INT DEFAULT 0;
ALTER TABLE products ADD COLUMN pos INT DEFAULT 0;

-- expense sheet (manual rows; coupon / wallet / product cost are worked out from orders automatically)
CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY, day TEXT, category TEXT, amount INT, note TEXT DEFAULT '', product_id INT DEFAULT 0, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_exp_day ON expenses(day);
