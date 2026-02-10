-- Migration: Pre-payments on inventory + Capital contributions table
-- Run this in your Supabase SQL Editor after the initial migration.

-- 1. Add pre-payment columns to inventory
ALTER TABLE inventory
  ADD COLUMN IF NOT EXISTS client_prepayment NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS client_name TEXT,
  ADD COLUMN IF NOT EXISTS expected_sell_price NUMERIC DEFAULT 0;

-- 2. Capital contributions table (money coming IN from investors/owner before purchases)
CREATE TABLE IF NOT EXISTS capital_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL DEFAULT auth.uid(),
  workspace_id UUID REFERENCES workspaces(id) NOT NULL,
  investor TEXT NOT NULL,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_capital_contributions_workspace ON capital_contributions(workspace_id);

-- RLS
ALTER TABLE capital_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view data" ON capital_contributions FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));
CREATE POLICY "Workspace members can insert data" ON capital_contributions FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));
CREATE POLICY "Workspace members can update data" ON capital_contributions FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));
CREATE POLICY "Workspace members can delete data" ON capital_contributions FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));
