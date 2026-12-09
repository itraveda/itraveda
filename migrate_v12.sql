-- v12: remove the ITRA100 coupon. NEW10, ITRAVEDA25 and your other coupons are not touched.
-- Run ONCE on the existing database:  npx wrangler d1 execute itraveda-db --remote --file=migrate_v12.sql
-- (You can also just press Delete next to ITRA100 in Admin -> Coupons.) Past orders keep the coupon name they used.
DELETE FROM coupon_uses WHERE code='ITRA100';
DELETE FROM coupon_grants WHERE code='ITRA100';
DELETE FROM coupons WHERE code='ITRA100';
