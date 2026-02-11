-- Allow Owners to view profiles of people assigned to their machines
CREATE POLICY "Owners can view assigned contractor profiles" 
ON profiles FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM machine_assignments ma
    JOIN machines m ON ma.machine_id = m.id
    WHERE ma.user_id = profiles.id
    AND m.owner_id = auth.uid()
  )
);

-- Also allow contractors to see the owner profile of machines they are assigned to (Optional but helpful)
CREATE POLICY "Contractors can view machine owner profiles"
ON profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM machine_assignments ma
    JOIN machines m ON ma.machine_id = m.id
    WHERE m.owner_id = profiles.id
    AND ma.user_id = auth.uid()
  )
);
