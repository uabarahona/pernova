import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { ExpenseRow, InvestorPaymentRow } from '@/lib/supabase'

// --- Expenses ---

export function useExpenses() {
  return useQuery({
    queryKey: ['expenses'],
    queryFn: async (): Promise<ExpenseRow[]> => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('date', { ascending: false })

      if (error) throw error
      return data as ExpenseRow[]
    },
  })
}

export function useCreateExpense() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: {
      description: string
      amount: number
      category: 'operational' | 'personal'
      date: string
    }) => {
      const { data, error } = await supabase
        .from('expenses')
        .insert(input)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
    },
  })
}

// --- Investor Payments ---

export function useInvestorPayments() {
  return useQuery({
    queryKey: ['investor_payments'],
    queryFn: async (): Promise<InvestorPaymentRow[]> => {
      const { data, error } = await supabase
        .from('investor_payments')
        .select('*')
        .is('deleted_at', null)
        .order('date', { ascending: false })

      if (error) throw error
      return data as InvestorPaymentRow[]
    },
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: {
      investor: string
      amount: number
      date: string
      note: string | null
    }) => {
      const { data, error } = await supabase
        .from('investor_payments')
        .insert(input)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investor_payments'] })
    },
  })
}
