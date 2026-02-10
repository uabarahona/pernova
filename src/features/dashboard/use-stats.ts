import { useMemo } from 'react'
import { useInventory } from '@/features/inventory/inventory-queries'
import { useSales } from '@/features/sales/sales-queries'
import { useExpenses, useInvestorPayments, useCapitalContributions } from '@/features/finances/finances-queries'
import { useAuth } from '@/features/auth/use-auth'
import { calculateStats, type DashboardStats } from '@/lib/calculations'

export function useStats() {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

  const { data: inventory = [], isLoading: invLoading } = useInventory()
  const { data: sales = [], isLoading: salesLoading } = useSales()
  const { data: expenses = [], isLoading: expLoading } = useExpenses()
  const { data: payments = [], isLoading: payLoading } = useInvestorPayments()
  const { data: capitalContributions = [], isLoading: capLoading } = useCapitalContributions()

  const isLoading = invLoading || salesLoading || expLoading || payLoading || capLoading

  const stats: DashboardStats = useMemo(
    () => calculateStats(inventory, sales, expenses, payments, ownerName, capitalContributions),
    [inventory, sales, expenses, payments, ownerName, capitalContributions]
  )

  return { stats, inventory, sales, expenses, payments, capitalContributions, isLoading }
}
