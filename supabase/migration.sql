-- Pernova (SP Manager) - Full Database Schema
-- Run this in your Supabase SQL Editor to set up all tables

-- Inventory items (perfumes)
CREATE TABLE inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  base_cost NUMERIC NOT NULL,
  paid_from_cash NUMERIC DEFAULT 0,
  price NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'transit' CHECK (status IN ('transit', 'stock', 'sold')),
  type TEXT NOT NULL DEFAULT 'whole',
  capacity NUMERIC NOT NULL CHECK (capacity > 0),
  remaining NUMERIC NOT NULL CHECK (remaining >= 0),
  tracking TEXT,
  investor TEXT NOT NULL DEFAULT 'Sebas',
  profit_split_owner NUMERIC NOT NULL DEFAULT 100 CHECK (profit_split_owner >= 0 AND profit_split_owner <= 100),
  profit_split_investor NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Extra costs per inventory item (shipping, customs, courier)
CREATE TABLE extra_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  item_id UUID REFERENCES inventory(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  paid_by TEXT NOT NULL DEFAULT 'Sebas',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Sales records (soft-deletable for financial safety)
CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  item_id UUID REFERENCES inventory(id),
  item_name TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  type TEXT NOT NULL CHECK (type IN ('whole', 'decant')),
  decant_size NUMERIC,
  price NUMERIC NOT NULL,
  cost NUMERIC NOT NULL,
  profit NUMERIC NOT NULL,
  investor TEXT,
  split_owner_bs NUMERIC NOT NULL DEFAULT 0,
  split_investor_bs NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ DEFAULT NULL
);

-- Expenses (operational and personal)
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL CHECK (category IN ('operational', 'personal')),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Investor payments (soft-deletable for financial safety)
CREATE TABLE investor_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  investor TEXT NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ DEFAULT NULL
);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON sales FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON investor_payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Indexes for common queries
CREATE INDEX idx_inventory_user_status ON inventory(user_id, status);
CREATE INDEX idx_sales_user_date ON sales(user_id, date) WHERE deleted_at IS NULL;
CREATE INDEX idx_extra_costs_item ON extra_costs(item_id);

-- Row Level Security (every table, same pattern)
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE extra_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE investor_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own data" ON inventory FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Users manage own data" ON extra_costs FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Users manage own data" ON sales FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Users manage own data" ON expenses FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Users manage own data" ON investor_payments FOR ALL USING (user_id = auth.uid());
