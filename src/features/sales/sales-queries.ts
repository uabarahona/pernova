import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { SaleRow } from '@/lib/supabase'

export function useSales() {
  return useQuery({
    queryKey: ['sales'],
    queryFn: async (): Promise<SaleRow[]> => {
      const { data, error } = await supabase
        .from('sales')
        .select('*')
        .is('deleted_at', null)
        .order('date', { ascending: false })

      if (error) throw error
      return data as SaleRow[]
    },
  })
}

interface CreateSaleInput {
  item_id: string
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
}

export function useCreateSale() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateSaleInput) => {
      // 1. Insert the sale
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert(input)
        .select()
        .single()

      if (saleError) throw saleError

      // 2. Update inventory item
      if (input.type === 'whole') {
        const { error: invError } = await supabase
          .from('inventory')
          .update({
            status: 'sold' as const,
            price: input.price,
            remaining: 0,
          })
          .eq('id', input.item_id)

        if (invError) throw invError
      } else {
        // Get current remaining
        const { data: item, error: fetchError } = await supabase
          .from('inventory')
          .select('remaining')
          .eq('id', input.item_id)
          .single()

        if (fetchError) throw fetchError

        const newRemaining = Math.max(0, item.remaining - (input.decant_size || 0))
        const { error: invError } = await supabase
          .from('inventory')
          .update({
            status: newRemaining <= 0 ? ('sold' as const) : ('stock' as const),
            remaining: newRemaining,
          })
          .eq('id', input.item_id)

        if (invError) throw invError
      }

      return sale
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export function useDeleteSale() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (saleId: string) => {
      const { error } = await supabase
        .from('sales')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', saleId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}
