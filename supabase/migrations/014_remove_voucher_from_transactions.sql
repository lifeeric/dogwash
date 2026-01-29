-- Remove voucher_code column from transactions table (reverting migration 012)
-- Voucher codes should only be stored in service_codes table
ALTER TABLE "public"."transactions" DROP COLUMN IF EXISTS "voucher_code";
DROP INDEX IF EXISTS idx_transactions_voucher_code;
