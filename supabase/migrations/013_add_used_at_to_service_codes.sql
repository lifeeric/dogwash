-- Add used_at column to service_codes table to track when vouchers are redeemed
ALTER TABLE "public"."service_codes" ADD COLUMN "used_at" TIMESTAMP WITH TIME ZONE;
