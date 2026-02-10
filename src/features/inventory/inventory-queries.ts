import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { InventoryItem, InventoryRow, ExtraCostRow } from '@/lib/supabase'
import { useWorkspace } from '@/features/workspaces/use-workspace'

// --- Queries ---

export function useInventory() {
  const { currentWorkspace } = useWorkspace()
  const workspaceId = currentWorkspace?.id

  return useQuery({
    queryKey: ['inventory', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<InventoryItem[]> => {
      const { data: items, error } = await supabase
        .from('inventory')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .order('created_at', { ascending: false })

      if (error) throw error

      const { data: costs, error: costsError } = await supabase
        .from('extra_costs')
        .select('*')
        .eq('workspace_id', workspaceId!)

      if (costsError) throw costsError

      return (items as InventoryRow[]).map((item) => ({
        ...item,
        extra_costs: (costs as ExtraCostRow[]).filter((c) => c.item_id === item.id),
      }))
    },
  })
}

// --- Mutations ---

interface CreateItemInput {
  name: string
  brand: string
  base_cost: number
  capacity: number
  remaining: number
  tracking: string
  investor: string
  profit_split_owner: number
  profit_split_investor: number
  paid_from_cash: number
  client_prepayment?: number
  client_name?: string | null
  expected_sell_price?: number
  deposit_funded_purchase?: boolean
  status?: 'transit' | 'stock' | 'sold'
}

export function useCreateItem() {
  const queryClient = useQueryClient()
  const { currentWorkspace } = useWorkspace()

  return useMutation({
    mutationFn: async (input: CreateItemInput) => {
      if (!currentWorkspace) throw new Error('No workspace selected')

      const { data, error } = await supabase
        .from('inventory')
        .insert({
          workspace_id: currentWorkspace.id,
          name: input.name,
          brand: input.brand,
          base_cost: input.base_cost,
          capacity: input.capacity,
          remaining: input.remaining,
          tracking: input.tracking || null,
          investor: input.investor,
          profit_split_owner: input.profit_split_owner,
          profit_split_investor: input.profit_split_investor,
          paid_from_cash: input.paid_from_cash,
          client_prepayment: input.client_prepayment || 0,
          client_name: input.client_name || null,
          expected_sell_price: input.expected_sell_price || 0,
          deposit_funded_purchase: input.deposit_funded_purchase ?? true,
          status: input.status || 'transit',
          price: 0,
          type: 'whole',
        })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

interface UpdateItemInput {
  id: string
  name: string
  brand: string
  base_cost: number
  capacity: number
  remaining: number
  tracking: string
  investor: string
  profit_split_owner: number
  profit_split_investor: number
  paid_from_cash: number
  client_prepayment?: number
  client_name?: string | null
  expected_sell_price?: number
  deposit_funded_purchase?: boolean
}

export function useUpdateItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateItemInput) => {
      const { data, error } = await supabase
        .from('inventory')
        .update({
          name: input.name,
          brand: input.brand,
          base_cost: input.base_cost,
          capacity: input.capacity,
          remaining: input.remaining,
          tracking: input.tracking || null,
          investor: input.investor,
          profit_split_owner: input.profit_split_owner,
          profit_split_investor: input.profit_split_investor,
          paid_from_cash: input.paid_from_cash,
          client_prepayment: input.client_prepayment || 0,
          client_name: input.client_name || null,
          expected_sell_price: input.expected_sell_price || 0,
          deposit_funded_purchase: input.deposit_funded_purchase ?? true,
        })
        .eq('id', input.id)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export function useReceiveItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (itemId: string) => {
      const { data, error } = await supabase
        .from('inventory')
        .update({ status: 'stock' as const })
        .eq('id', itemId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export function useAdjustStock() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      itemId,
      remaining,
    }: {
      itemId: string
      remaining: number
    }) => {
      const { data, error } = await supabase
        .from('inventory')
        .update({ remaining })
        .eq('id', itemId)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

// --- Extra Costs ---

export function useAddExtraCost() {
  const queryClient = useQueryClient()
  const { currentWorkspace } = useWorkspace()

  return useMutation({
    mutationFn: async (input: {
      item_id: string
      description: string
      amount: number
      paid_by: string
    }) => {
      if (!currentWorkspace) throw new Error('No workspace selected')

      const { data, error } = await supabase
        .from('extra_costs')
        .insert({ ...input, workspace_id: currentWorkspace.id })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export function useDeleteExtraCost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (costId: string) => {
      const { error } = await supabase.from('extra_costs').delete().eq('id', costId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}
