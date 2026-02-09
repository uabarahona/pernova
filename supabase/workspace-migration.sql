-- ============================================================
-- Pernova Multi-Tenant Workspace Migration
-- Run this in your Supabase SQL Editor AFTER the initial migration.sql
-- ============================================================

-- 1. Create workspaces table
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create workspace members table
CREATE TABLE workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- 3. Create workspace invitations table
CREATE TABLE workspace_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL,
  invited_by UUID REFERENCES auth.users(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days')
);

-- 4. Add workspace_id to all data tables
ALTER TABLE inventory ADD COLUMN workspace_id UUID REFERENCES workspaces(id);
ALTER TABLE extra_costs ADD COLUMN workspace_id UUID REFERENCES workspaces(id);
ALTER TABLE sales ADD COLUMN workspace_id UUID REFERENCES workspaces(id);
ALTER TABLE expenses ADD COLUMN workspace_id UUID REFERENCES workspaces(id);
ALTER TABLE investor_payments ADD COLUMN workspace_id UUID REFERENCES workspaces(id);

-- 5. Indexes
CREATE INDEX idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_invitations_email ON workspace_invitations(email) WHERE status = 'pending';
CREATE INDEX idx_inventory_workspace_status ON inventory(workspace_id, status);
CREATE INDEX idx_sales_workspace_date ON sales(workspace_id, date) WHERE deleted_at IS NULL;
CREATE INDEX idx_extra_costs_workspace ON extra_costs(workspace_id);
CREATE INDEX idx_expenses_workspace ON expenses(workspace_id);
CREATE INDEX idx_investor_payments_workspace ON investor_payments(workspace_id);

-- Drop old user-based indexes (replaced by workspace-based ones)
DROP INDEX IF EXISTS idx_inventory_user_status;
DROP INDEX IF EXISTS idx_sales_user_date;

-- 6. Enable RLS on new tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invitations ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for workspaces
CREATE POLICY "Members can view workspace"
  ON workspaces FOR SELECT
  USING (id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Authenticated users can create workspaces"
  ON workspaces FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

CREATE POLICY "Owners can update workspace"
  ON workspaces FOR UPDATE
  USING (id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role = 'owner'));

CREATE POLICY "Owners can delete workspace"
  ON workspaces FOR DELETE
  USING (id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role = 'owner'));

-- 8. RLS Policies for workspace_members
CREATE POLICY "Members can view workspace members"
  ON workspace_members FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Owners can add members"
  ON workspace_members FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role = 'owner')
  );

-- Allow creator to self-insert as first owner (bootstrap)
CREATE POLICY "Creator can self-insert as owner"
  ON workspace_members FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'owner'
    AND workspace_id IN (SELECT id FROM workspaces WHERE created_by = auth.uid())
  );

CREATE POLICY "Owners can remove members"
  ON workspace_members FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role = 'owner'));

-- 9. RLS Policies for workspace_invitations
CREATE POLICY "Owners can manage invitations"
  ON workspace_invitations FOR ALL
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role = 'owner'));

CREATE POLICY "Invitees can view own invitations"
  ON workspace_invitations FOR SELECT
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "Invitees can update own invitations"
  ON workspace_invitations FOR UPDATE
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

-- 10. Drop old user-based RLS policies on data tables
DROP POLICY IF EXISTS "Users manage own data" ON inventory;
DROP POLICY IF EXISTS "Users manage own data" ON extra_costs;
DROP POLICY IF EXISTS "Users manage own data" ON sales;
DROP POLICY IF EXISTS "Users manage own data" ON expenses;
DROP POLICY IF EXISTS "Users manage own data" ON investor_payments;

-- 11. New workspace-based RLS policies on data tables
-- Helper: check if user is member of the workspace
-- SELECT policies
CREATE POLICY "Workspace members can view data" ON inventory FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can view data" ON extra_costs FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can view data" ON sales FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can view data" ON expenses FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can view data" ON investor_payments FOR SELECT
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

-- INSERT policies
CREATE POLICY "Workspace members can insert data" ON inventory FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can insert data" ON extra_costs FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can insert data" ON sales FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can insert data" ON expenses FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can insert data" ON investor_payments FOR INSERT
  WITH CHECK (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

-- UPDATE policies
CREATE POLICY "Workspace members can update data" ON inventory FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can update data" ON extra_costs FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can update data" ON sales FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can update data" ON expenses FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can update data" ON investor_payments FOR UPDATE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

-- DELETE policies
CREATE POLICY "Workspace members can delete data" ON inventory FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can delete data" ON extra_costs FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can delete data" ON sales FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can delete data" ON expenses FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

CREATE POLICY "Workspace members can delete data" ON investor_payments FOR DELETE
  USING (workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()));

-- 12. Auto-accept invitations when a user signs up
-- This function runs after a new user is created in auth.users
CREATE OR REPLACE FUNCTION handle_invitation_on_signup()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Find pending invitations for this email and auto-accept
  INSERT INTO workspace_members (workspace_id, user_id, role)
  SELECT workspace_id, NEW.id, 'member'
  FROM workspace_invitations
  WHERE lower(email) = lower(NEW.email)
    AND status = 'pending'
    AND expires_at > now();

  -- Mark those invitations as accepted
  UPDATE workspace_invitations
  SET status = 'accepted'
  WHERE lower(email) = lower(NEW.email)
    AND status = 'pending';

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_invitation_on_signup();
