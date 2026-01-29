-- Add amount_charged to device_logs for financial tracking
ALTER TABLE "public"."device_logs" ADD COLUMN "amount_charged" NUMERIC(10,2);
