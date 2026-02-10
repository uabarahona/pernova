import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Check .env.local')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// --- Database Types ---

// --- Workspace Types ---

export interface WorkspaceRow {
  id: string
  name: string
  created_by: string
  created_at: string
}

export interface WorkspaceMemberRow {
  id: string
  workspace_id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
}

export interface WorkspaceInvitationRow {
  id: string
  workspace_id: string
  email: string
  invited_by: string
  status: 'pending' | 'accepted' | 'expired'
  created_at: string
  expires_at: string
}

export interface InventoryRow {
  id: string
  user_id: string
  workspace_id: string
  name: string
  brand: string
  base_cost: number
  paid_from_cash: number
  price: number
  status: 'transit' | 'stock' | 'sold'
  type: string
  capacity: number
  remaining: number
  tracking: string | null
  investor: string
  profit_split_owner: number
  profit_split_investor: number
  client_prepayment: number
  client_name: string | null
  expected_sell_price: number
  deposit_funded_purchase: boolean
  created_at: string
  updated_at: string
}

export interface ExtraCostRow {
  id: string
  user_id: string
  workspace_id: string
  item_id: string
  description: string
  amount: number
  paid_by: string
  created_at: string
}

export interface SaleRow {
  id: string
  user_id: string
  workspace_id: string
  item_id: string | null
  item_name: string
  date: string
  type: 'whole' | 'decant'
  decant_size: number | null
  price: number
  cost: number
  profit: number
  investor: string | null
  split_owner_bs: number
  split_investor_bs: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ExpenseRow {
  id: string
  user_id: string
  workspace_id: string
  description: string
  amount: number
  category: 'operational' | 'personal'
  date: string
  created_at: string
}

export interface InvestorPaymentRow {
  id: string
  user_id: string
  workspace_id: string
  investor: string
  amount: number
  date: string
  note: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface CapitalContributionRow {
  id: string
  user_id: string
  workspace_id: string
  investor: string
  amount: number
  date: string
  note: string | null
  created_at: string
}

// Inventory item with extra costs joined
export interface InventoryItem extends InventoryRow {
  extra_costs: ExtraCostRow[]
}
