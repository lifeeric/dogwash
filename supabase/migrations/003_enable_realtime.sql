-- Enable Supabase Realtime for the machines table
ALTER TABLE machines REPLICA IDENTITY FULL;
-- Note: You may also need to manually add the table to the supabase_realtime publication
-- in the Supabase Dashboard if the following command fails due to user permissions.
-- ALTER PUBLICATION supabase_realtime ADD TABLE machines;
