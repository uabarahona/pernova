import { useMemo } from 'react'
import { useInventory } from '@/features/inventory/inventory-queries'
import { useSales } from '@/features/sales/sales-queries'
import { useExpenses, useInvestorPayments } from '@/features/finances/finances-queries'
import { useAuth } from '@/features/auth/use-auth'
import { calculateStats, type DashboardStats } from '@/lib/calculations'

export function useStats() {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

  const { data: inventory = [], isLoading: invLoading } = useInventory()
  const { data: sales = [], isLoading: salesLoading } = useSales()
  const { data: expenses = [], isLoading: expLoading } = useExpenses()
  const { data: payments = [], isLoading: payLoading } = useInvestorPayments()

  const isLoading = invLoading || salesLoading || expLoading || payLoading

  const stats: DashboardStats = useMemo(
    () => calculateStats(inventory, sales, expenses, payments, ownerName),
    [inventory, sales, expenses, payments, ownerName]
  )

  return { stats, inventory, sales, expenses, payments, isLoading }
}
