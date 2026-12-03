-- v8: gender and date of birth collected at sign-up.
-- Run ONCE on the existing database BEFORE deploying this version:
--   npx wrangler d1 execute itraveda-db --remote --file=migrate_v8.sql
ALTER TABLE users ADD COLUMN gender TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN dob TEXT DEFAULT '';
