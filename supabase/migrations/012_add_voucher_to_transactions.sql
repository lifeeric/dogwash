-- Add voucher_code column to transactions table
ALTER TABLE "public"."transactions" ADD COLUMN "voucher_code" TEXT;

-- Add index for quick lookups by voucher code
CREATE INDEX idx_transactions_voucher_code ON transactions(voucher_code);
