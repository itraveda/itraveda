-- v14 (optional): back-in-stock alerts table. The site creates it by itself on first use, so you can skip this file.
-- Run ONCE if you prefer to create it yourself:  npx wrangler d1 execute itraveda-db --remote --file=migrate_v14.sql
CREATE TABLE IF NOT EXISTS stock_alerts(email TEXT, product_id INT, created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(email,product_id));
CREATE INDEX IF NOT EXISTS idx_alerts_product ON stock_alerts(product_id);
