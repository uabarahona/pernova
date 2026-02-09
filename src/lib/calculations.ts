import type { InventoryItem, SaleRow, ExpenseRow, InvestorPaymentRow } from './supabase'

export interface InvestorAccount {
  name: string
  capital: number
  profit: number
  paid: number
  totalOwed: number
}

export interface DashboardStats {
  totalSales: number
  ownerNetProfit: number
  globalNetProfit: number
  globalMarginPercent: number
  operationalExpenses: number
  personalExpenses: number
  activeStockValue: number
  ownerInvestedActive: number
  othersInvestedActive: number
  investorsList: InvestorAccount[]
  totalDebt: number
  cashOnHand: number
  ownerCash: number
  totalAdvancedByOwner: number
  totalInventoryPaidFromCash: number
}

export function getItemTotalCost(item: InventoryItem): number {
  const extraCosts = item.extra_costs || []
  return item.base_cost + extraCosts.reduce((sum, c) => sum + c.amount, 0)
}

export function getCostForSale(
  totalItemCost: number,
  capacity: number,
  type: 'whole' | 'decant',
  decantSize: number
): number {
  if (type === 'whole') return totalItemCost
  return (totalItemCost / capacity) * decantSize
}

/**
 * @param ownerName - The name used as the "owner" investor (previously hardcoded as "Sebas").
 *   Items whose investor matches this name are considered self-owned.
 */
export function calculateStats(
  inventory: InventoryItem[],
  sales: SaleRow[],
  expenses: ExpenseRow[],
  payments: InvestorPaymentRow[],
  ownerName: string = 'Yo'
): DashboardStats {
  let ownerNetProfit = 0
  let globalNetProfit = 0
  let totalSales = 0
  let activeStockValue = 0
  let ownerInvestedActive = 0
  let othersInvestedActive = 0
  let operationalExpenses = 0
  let personalExpenses = 0
  let totalPaidToInvestors = 0
  let totalAdvancedByOwner = 0
  let totalInventoryPaidFromCash = 0

  const investorsMap: Record<string, { capital: number; profit: number; paid: number }> = {}

  // 1. Stock (Active Investment)
  inventory.forEach((item) => {
    const extraCosts = item.extra_costs || []
    const totalItemCost = item.base_cost + extraCosts.reduce((sum, c) => sum + c.amount, 0)
    const percentRemaining = item.capacity > 0 ? item.remaining / item.capacity : 0

    if (item.paid_from_cash) {
      totalInventoryPaidFromCash += item.paid_from_cash
    }

    extraCosts.forEach((cost) => {
      if (cost.paid_by === ownerName) totalAdvancedByOwner += cost.amount
    })

    if (item.status !== 'sold') {
      const currentItemValue = totalItemCost * percentRemaining
      activeStockValue += currentItemValue

      if (item.investor === ownerName) {
        ownerInvestedActive += currentItemValue
      } else {
        othersInvestedActive += currentItemValue
      }

      if (item.investor && item.investor !== ownerName) {
        if (!investorsMap[item.investor])
          investorsMap[item.investor] = { capital: 0, profit: 0, paid: 0 }
        investorsMap[item.investor].capital += currentItemValue
      }
    }
  })

  // 2. Sales
  sales.forEach((sale) => {
    totalSales += sale.price
    ownerNetProfit += sale.split_owner_bs
    globalNetProfit += sale.profit

    if (sale.investor && sale.investor !== ownerName) {
      if (!investorsMap[sale.investor])
        investorsMap[sale.investor] = { capital: 0, profit: 0, paid: 0 }
      investorsMap[sale.investor].profit += sale.split_investor_bs
      investorsMap[sale.investor].capital += sale.cost
    }
  })

  // 3. Payments & Expenses
  payments.forEach((pay) => {
    totalPaidToInvestors += pay.amount
    if (pay.investor && pay.investor !== ownerName) {
      if (!investorsMap[pay.investor])
        investorsMap[pay.investor] = { capital: 0, profit: 0, paid: 0 }
      investorsMap[pay.investor].paid += pay.amount
    }
  })

  expenses.forEach((exp) => {
    if (exp.category === 'operational') operationalExpenses += exp.amount
    if (exp.category === 'personal') personalExpenses += exp.amount
  })

  const cashOnHand =
    totalSales -
    operationalExpenses -
    personalExpenses -
    totalPaidToInvestors -
    totalAdvancedByOwner -
    totalInventoryPaidFromCash

  let totalDebt = 0
  const investorsList = Object.keys(investorsMap).map((name) => {
    const data = investorsMap[name]
    const owed = data.capital + data.profit - data.paid
    totalDebt += owed
    return { name, totalOwed: owed, ...data }
  })

  const ownerCash = cashOnHand - totalDebt
  const finalOwnerNetProfit = ownerNetProfit - operationalExpenses
  const finalGlobalNetProfit = globalNetProfit - operationalExpenses
  const globalMarginPercent =
    totalSales > 0 ? (finalGlobalNetProfit / totalSales) * 100 : 0

  return {
    totalSales,
    ownerNetProfit: finalOwnerNetProfit,
    globalNetProfit: finalGlobalNetProfit,
    globalMarginPercent,
    operationalExpenses,
    personalExpenses,
    activeStockValue,
    ownerInvestedActive,
    othersInvestedActive,
    investorsList,
    totalDebt,
    cashOnHand,
    ownerCash,
    totalAdvancedByOwner,
    totalInventoryPaidFromCash,
  }
}
