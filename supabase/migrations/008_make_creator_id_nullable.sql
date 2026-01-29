-- Make creator_id nullable for guest vouchers
ALTER TABLE "public"."service_codes" ALTER COLUMN "creator_id" DROP NOT NULL;
