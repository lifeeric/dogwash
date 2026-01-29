-- Fix infinite recursion in machines and machine_assignments RLS
-- Migration: 006_fix_recursion_logic.sql

-- 1. Create a security definer function to check machine ownership safely
CREATE OR REPLACE FUNCTION is_machine_owner(m_id UUID) 
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM machines 
    WHERE id = m_id 
    AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Update machine_assignments policies
-- We remove the raw subquery to machines and use our secure function instead
DROP POLICY IF EXISTS "Owners can manage assignments for their machines" ON machine_assignments;
DROP POLICY IF EXISTS "Owners can manage assignments" ON machine_assignments;

CREATE POLICY "Owners can manage assignments" 
ON machine_assignments FOR ALL 
USING (
  is_machine_owner(machine_id) OR is_admin()
);

-- 3. Update machines policies for clarity and safety
DROP POLICY IF EXISTS "Owners can manage own machines" ON machines;
CREATE POLICY "Owners can manage own machines" 
ON machines FOR ALL 
USING (
  owner_id = auth.uid() OR is_admin()
);

-- 4. Groomers can only see machines they are assigned to
DROP POLICY IF EXISTS "Groomers can view assigned machines" ON machines;
CREATE POLICY "Groomers can view assigned machines" 
ON machines FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM machine_assignments 
    WHERE machine_id = machines.id 
    AND user_id = auth.uid()
  )
);

-- 5. Public visibility for status (required for QR flow)
-- This should remain for customer guest flow
DROP POLICY IF EXISTS "Public status view" ON machines;
CREATE POLICY "Public status view" ON machines FOR SELECT USING (true);
