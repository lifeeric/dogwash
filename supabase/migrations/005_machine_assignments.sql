-- Create table for machine assignments (Groomers to Machines)
CREATE TABLE IF NOT EXISTS machine_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id UUID REFERENCES machines(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(machine_id, user_id)
);

-- Enable RLS
ALTER TABLE machine_assignments ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Owners can manage assignments for their machines" 
ON machine_assignments FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM machines 
    WHERE id = machine_id 
    AND (owner_id = auth.uid() OR is_admin())
  )
);

CREATE POLICY "Groomers can view their assignments" 
ON machine_assignments FOR SELECT 
USING (user_id = auth.uid());

-- Update machines policy to allow assigned groomers to view
DROP POLICY IF EXISTS "Public status view" ON machines;
CREATE POLICY "Public status view" ON machines FOR SELECT USING (true);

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
