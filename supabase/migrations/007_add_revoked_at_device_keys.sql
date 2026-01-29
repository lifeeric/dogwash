-- Add revoked_at to device_keys to support rotation and active key lookup
ALTER TABLE device_keys ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;

-- Also unique constraint on machine_id + revoked_at is tricky with NULLs
-- But we only want one active key per machine at a time.
-- The API already handles rotation by setting revoked_at = NOW() on old keys.
