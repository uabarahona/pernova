import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { ExpenseRow, InvestorPaymentRow, CapitalContributionRow } from '@/lib/supabase'
import { useWorkspace } from '@/features/workspaces/use-workspace'

// --- Expenses ---

export function useExpenses() {
  const { currentWorkspace } = useWorkspace()
  const workspaceId = currentWorkspace?.id

  return useQuery({
    queryKey: ['expenses', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<ExpenseRow[]> => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .order('date', { ascending: false })

      if (error) throw error
      return data as ExpenseRow[]
    },
  })
}

export function useCreateExpense() {
  const queryClient = useQueryClient()
  const { currentWorkspace } = useWorkspace()

  return useMutation({
    mutationFn: async (input: {
      description: string
      amount: number
      category: 'operational' | 'personal'
      date: string
    }) => {
      if (!currentWorkspace) throw new Error('No workspace selected')

      const { data, error } = await supabase
        .from('expenses')
        .insert({ ...input, workspace_id: currentWorkspace.id })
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
  const { currentWorkspace } = useWorkspace()
  const workspaceId = currentWorkspace?.id

  return useQuery({
    queryKey: ['investor_payments', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<InvestorPaymentRow[]> => {
      const { data, error } = await supabase
        .from('investor_payments')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .is('deleted_at', null)
        .order('date', { ascending: false })

      if (error) throw error
      return data as InvestorPaymentRow[]
    },
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()
  const { currentWorkspace } = useWorkspace()

  return useMutation({
    mutationFn: async (input: {
      investor: string
      amount: number
      date: string
      note: string | null
    }) => {
      if (!currentWorkspace) throw new Error('No workspace selected')

      const { data, error } = await supabase
        .from('investor_payments')
        .insert({ ...input, workspace_id: currentWorkspace.id })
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

// --- Capital Contributions ---

export function useCapitalContributions() {
  const { currentWorkspace } = useWorkspace()
  const workspaceId = currentWorkspace?.id

  return useQuery({
    queryKey: ['capital_contributions', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<CapitalContributionRow[]> => {
      const { data, error } = await supabase
        .from('capital_contributions')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .order('date', { ascending: false })

      if (error) throw error
      return data as CapitalContributionRow[]
    },
  })
}

export function useCreateCapitalContribution() {
  const queryClient = useQueryClient()
  const { currentWorkspace } = useWorkspace()

  return useMutation({
    mutationFn: async (input: {
      investor: string
      amount: number
      date: string
      note: string | null
    }) => {
      if (!currentWorkspace) throw new Error('No workspace selected')

      const { data, error } = await supabase
        .from('capital_contributions')
        .insert({ ...input, workspace_id: currentWorkspace.id })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['capital_contributions'] })
    },
  })
}
