-- v13 (optional, safe to run more than once): extra indexes so the busiest lookups stay fast as orders, users and wallet rows grow.
-- Run ONCE:  npx wrangler d1 execute itraveda-db --remote --file=migrate_v13.sql
CREATE INDEX IF NOT EXISTS idx_orders_payid ON orders(pay_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created);
CREATE INDEX IF NOT EXISTS idx_users_referred ON users(referred_by);
CREATE INDEX IF NOT EXISTS idx_cuses_user ON coupon_uses(user_id);
CREATE INDEX IF NOT EXISTS idx_wtx_order ON wallet_tx(order_id);
CREATE INDEX IF NOT EXISTS idx_rl_exp ON rl(exp);
CREATE INDEX IF NOT EXISTS idx_otps_exp ON otps(exp);
