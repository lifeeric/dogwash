-- 10. TRANSACTIONS LEDGER
CREATE TABLE "public"."transactions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "machine_id" UUID REFERENCES machines(id),
  "owner_id" UUID REFERENCES profiles(id),
  "payer_id" UUID REFERENCES profiles(id), -- Null if Guest
  "stripe_session_id" TEXT UNIQUE,
  "amount_total" NUMERIC(10,2) NOT NULL,
  "amount_platform_fee" NUMERIC(10,2) NOT NULL,
  "amount_owner_net" NUMERIC(10,2) NOT NULL,
  "currency" TEXT DEFAULT 'usd',
  "status" TEXT NOT NULL DEFAULT 'completed',
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ENABLE RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- POLICIES
CREATE POLICY "Admins can view all transactions" ON transactions FOR SELECT 
USING (is_admin());

CREATE POLICY "Owners can view own machine transactions" ON transactions FOR SELECT 
USING (owner_id = auth.uid());

CREATE POLICY "Customers can view own transactions" ON transactions FOR SELECT 
USING (payer_id = auth.uid());

-- Indexes for performance
CREATE INDEX idx_transactions_machine_id ON transactions(machine_id);
CREATE INDEX idx_transactions_owner_id ON transactions(owner_id);
CREATE INDEX idx_transactions_payer_id ON transactions(payer_id);
