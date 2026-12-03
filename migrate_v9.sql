-- v9: sign-out-everywhere after a password change, sign-up date, faster lookups.
-- Run ONCE on the existing database BEFORE deploying this version (after migrate_v8.sql):
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v9.sql
ALTER TABLE users ADD COLUMN pw_at INT DEFAULT 0;
ALTER TABLE users ADD COLUMN created TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_users_email ON users(lower(email));
CREATE INDEX IF NOT EXISTS idx_orders_ref ON orders(ref);
