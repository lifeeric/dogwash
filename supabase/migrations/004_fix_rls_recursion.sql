
-- Create a security definer function to check if the user is an admin without recursion
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Use the function in the policy
CREATE POLICY "Admins can view all profiles" 
ON profiles FOR ALL 
USING (is_admin());

-- Also update other policies to use this function for cleaner code and better performance
DROP POLICY IF EXISTS "Owners can manage own machines" ON machines;
CREATE POLICY "Owners can manage own machines" 
ON machines FOR ALL 
USING (
  owner_id = auth.uid() OR is_admin()
);

DROP POLICY IF EXISTS "Admins manage device keys" ON device_keys;
CREATE POLICY "Admins manage device keys" 
ON device_keys FOR ALL 
USING (is_admin());

DROP POLICY IF EXISTS "Users can view relevant logs" ON device_logs;
CREATE POLICY "Users can view relevant logs" 
ON device_logs FOR SELECT 
USING (
  actor_id = auth.uid() OR 
  payer_id = auth.uid() OR 
  is_admin() OR
  EXISTS (SELECT 1 FROM machines WHERE id = machine_id AND owner_id = auth.uid())
);
