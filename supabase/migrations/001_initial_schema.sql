-- PetScrub Database Schema

-- 1. USERS & WALLETS (Profiles)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT CHECK (role IN ('admin', 'owner', 'contractor', 'customer')) NOT NULL DEFAULT 'customer',
  credits_available INTEGER DEFAULT 0,
  credits_reserved INTEGER DEFAULT 0,
  stripe_connect_id TEXT, -- For Tenants/Owners
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. MACHINES (Units)
CREATE TABLE machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES profiles(id),
  name TEXT NOT NULL,
  status TEXT CHECK (status IN ('online', 'offline')) DEFAULT 'offline',
  active_until TIMESTAMP WITH TIME ZONE,
  price_self_serve INTEGER DEFAULT 15,
  price_service INTEGER DEFAULT 35,
  soap_level INTEGER DEFAULT 100,
  last_sync TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. DEVICE KEYS
CREATE TABLE device_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id UUID REFERENCES machines(id) UNIQUE NOT NULL,
  key_value TEXT NOT NULL UNIQUE, -- The actual key used in headers
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_device_keys_value ON device_keys(key_value);

-- 4. SERVICE VOUCHERS (Service Codes)
CREATE TABLE service_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, -- e.g., '882910'
  creator_id UUID REFERENCES profiles(id) NOT NULL, -- The Customer
  machine_id UUID REFERENCES machines(id) NOT NULL,
  status TEXT CHECK (status IN ('pending', 'used', 'cancelled')) DEFAULT 'pending',
  amount_credits INTEGER DEFAULT 35,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '24 hours'
);
CREATE INDEX idx_service_codes_code ON service_codes(code) WHERE status = 'pending';

-- 5. DEVICE LOGS (The Black Box)
CREATE TABLE device_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id UUID REFERENCES machines(id),
  actor_id UUID REFERENCES profiles(id), -- Who triggered it (Admin/Contractor/Customer)
  payer_id UUID REFERENCES profiles(id), -- Who paid (Customer). NULL if Override.
  action_type TEXT CHECK (action_type IN ('SELF_SERVE', 'VOUCHER_REDEEM', 'MANUAL_OVERRIDE')),
  metadata JSONB, -- For extra info like Stripe session IDs
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_logs ENABLE ROW LEVEL SECURITY;

-- RLS POLICIES (Preliminary)

-- Profiles: Users can see their own profile. Admins see everything.
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Machines: Anyone can see status? (For QR checks). Owners see their own.
CREATE POLICY "Public status view" ON machines FOR SELECT USING (true);
CREATE POLICY "Owners can manage own machines" ON machines FOR ALL USING (
  owner_id = auth.uid() OR 
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Device Keys: Only Admins can manage keys.
CREATE POLICY "Admins manage device keys" ON device_keys FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Service Codes
CREATE POLICY "Customers can view own codes" ON service_codes FOR SELECT USING (creator_id = auth.uid());
CREATE POLICY "Contractors can redeem codes" ON service_codes FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('contractor', 'owner', 'admin'))
);

-- Device Logs
CREATE POLICY "Users can view relevant logs" ON device_logs FOR SELECT USING (
  actor_id = auth.uid() OR payer_id = auth.uid() OR
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
);
-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
