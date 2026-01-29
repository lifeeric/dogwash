-- Update the handle_new_user trigger to default to 'owner' instead of 'customer'
-- As requested, this platform is for Tenders (Owners), not end-user customers.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name',
    'owner' -- CHANGED from 'customer'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
