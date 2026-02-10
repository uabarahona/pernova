import type { InventoryItem, SaleRow, ExpenseRow, InvestorPaymentRow, CapitalContributionRow } from './supabase'

export interface InvestorAccount {
  name: string
  capital: number
  profit: number
  paid: number
  totalOwed: number
}

export interface InvestorCapitalBalance {
  name: string
  contributed: number
  spentOnItems: number
  available: number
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
  investorsCashList: InvestorAccount[]
  totalDebt: number
  cashDebt: number
  cashOnHand: number
  ownerCash: number
  totalAdvancedByOwner: number
  totalInventoryPaidFromCash: number
  totalCapitalContributions: number
  clientDepositsOnUnsold: number
  capitalBalances: InvestorCapitalBalance[]
  totalCapitalInvested: number
  fundedByPrepayments: number
  fundedByCash: number
  fundedExternally: number
  totalSoldCost: number
  totalAssets: number
  businessValue: number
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
  ownerName: string = 'Yo',
  capitalContributions: CapitalContributionRow[] = []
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
  let clientDepositsOnUnsold = 0
  let totalCapitalContributions = 0
  let totalCapitalInvested = 0
  let fundedByPrepayments = 0
  let fundedByCash = 0
  let fundedExternally = 0
  let totalSoldCost = 0

  const investorsMap: Record<string, { capital: number; profit: number; paid: number }> = {}
  // Cash-only investor tracking: only sold items' cost + profit (what's actually in the cash)
  const investorsCashMap: Record<string, { capital: number; profit: number; paid: number }> = {}
  // Capital tracking: contributed vs spent per investor
  const capitalMap: Record<string, { contributed: number; spentOnItems: number }> = {}

  // 0. Capital Contributions (money IN)
  capitalContributions.forEach((c) => {
    totalCapitalContributions += c.amount
    if (!capitalMap[c.investor]) capitalMap[c.investor] = { contributed: 0, spentOnItems: 0 }
    capitalMap[c.investor].contributed += c.amount
  })

  // 1. Stock (Active Investment)
  inventory.forEach((item) => {
    const extraCosts = item.extra_costs || []
    const totalItemCost = item.base_cost + extraCosts.reduce((sum, c) => sum + c.amount, 0)
    const percentRemaining = item.capacity > 0 ? item.remaining / item.capacity : 0

    // paid_from_cash and client_prepayment are INDEPENDENT sources:
    // - paid_from_cash = existing business cash used to buy the item
    // - client_prepayment = money from the client that goes directly toward the item cost
    // They don't offset each other.
    const prepay = item.client_prepayment || 0

    if (item.paid_from_cash) {
      totalInventoryPaidFromCash += item.paid_from_cash
    }

    // Client deposits on unsold items count as cash in the box
    if (item.status !== 'sold' && prepay > 0) {
      if (item.deposit_funded_purchase === false) {
        // Deposit came AFTER purchase — full amount is cash
        clientDepositsOnUnsold += prepay
      } else {
        // Deposit funded the purchase — only surplus is cash
        clientDepositsOnUnsold += Math.max(0, prepay - totalItemCost)
      }
    }

    // Track how much capital was spent on items per investor
    if (item.paid_from_cash > 0) {
      if (!capitalMap[item.investor]) capitalMap[item.investor] = { contributed: 0, spentOnItems: 0 }
      capitalMap[item.investor].spentOnItems += item.paid_from_cash
    }

    // Total NEW capital injected (excludes recycled cash — that's not new money)
    totalCapitalInvested += totalItemCost - item.paid_from_cash
    fundedByPrepayments += Math.min(prepay, totalItemCost) // prepay covers up to the cost
    fundedByCash += item.paid_from_cash
    // External = cost not covered by prepay or cash (owner/investor brought new money)
    fundedExternally += Math.max(0, totalItemCost - Math.min(prepay, totalItemCost) - item.paid_from_cash)
    if (item.status === 'sold') {
      totalSoldCost += totalItemCost
    }

    // Client prepayments on unsold items — already handled above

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

      // Cash map: sold items = money actually in the cash box
      if (!investorsCashMap[sale.investor])
        investorsCashMap[sale.investor] = { capital: 0, profit: 0, paid: 0 }
      investorsCashMap[sale.investor].profit += sale.split_investor_bs
      investorsCashMap[sale.investor].capital += sale.cost
    }
  })

  // 3. Payments & Expenses
  payments.forEach((pay) => {
    totalPaidToInvestors += pay.amount
    if (pay.investor && pay.investor !== ownerName) {
      if (!investorsMap[pay.investor])
        investorsMap[pay.investor] = { capital: 0, profit: 0, paid: 0 }
      investorsMap[pay.investor].paid += pay.amount

      // Also track in cash map
      if (!investorsCashMap[pay.investor])
        investorsCashMap[pay.investor] = { capital: 0, profit: 0, paid: 0 }
      investorsCashMap[pay.investor].paid += pay.amount
    }
  })

  expenses.forEach((exp) => {
    if (exp.category === 'operational') operationalExpenses += exp.amount
    if (exp.category === 'personal') personalExpenses += exp.amount
  })

  // cashOnHand: total physical cash available
  const cashOnHand =
    totalSales +
    totalCapitalContributions +
    clientDepositsOnUnsold -
    operationalExpenses -
    personalExpenses -
    totalPaidToInvestors -
    totalAdvancedByOwner -
    totalInventoryPaidFromCash

  // Add unspent capital contributions to investor debt
  // If an investor contributed money but it hasn't been spent on items yet,
  // that money is in the cash box and belongs to the investor.
  Object.keys(capitalMap).forEach((name) => {
    if (name === ownerName) return
    const unspent = Math.max(0, capitalMap[name].contributed - capitalMap[name].spentOnItems)
    if (unspent > 0) {
      if (!investorsMap[name]) investorsMap[name] = { capital: 0, profit: 0, paid: 0 }
      investorsMap[name].capital += unspent

      // Unspent capital IS in the cash box
      if (!investorsCashMap[name]) investorsCashMap[name] = { capital: 0, profit: 0, paid: 0 }
      investorsCashMap[name].capital += unspent
    }
  })

  // Total debt = everything owed (including unsold inventory value)
  let totalDebt = 0
  const investorsList = Object.keys(investorsMap).map((name) => {
    const data = investorsMap[name]
    const owed = data.capital + data.profit - data.paid
    totalDebt += owed
    return { name, totalOwed: owed, ...data }
  })

  // Cash debt = only what's owed from actual cash (sold items + unspent capital - payments)
  let cashDebt = 0
  const investorsCashList = Object.keys(investorsCashMap).map((name) => {
    const data = investorsCashMap[name]
    const owed = data.capital + data.profit - data.paid
    cashDebt += Math.max(0, owed)
    return { name, totalOwed: Math.max(0, owed), ...data }
  }).filter((inv) => inv.totalOwed > 0 || inv.capital > 0 || inv.profit > 0)

  // Build capital balances for the "Dinero Disponible" breakdown
  const capitalBalances: InvestorCapitalBalance[] = Object.keys(capitalMap).map((name) => {
    const data = capitalMap[name]
    return {
      name,
      contributed: data.contributed,
      spentOnItems: data.spentOnItems,
      available: Math.max(0, data.contributed - data.spentOnItems),
    }
  })

  const ownerCash = cashOnHand - cashDebt
  const finalOwnerNetProfit = ownerNetProfit - operationalExpenses
  const finalGlobalNetProfit = globalNetProfit - operationalExpenses
  const globalMarginPercent =
    totalSales > 0 ? (finalGlobalNetProfit / totalSales) * 100 : 0

  const totalAssets = cashOnHand + activeStockValue
  const businessValue = totalAssets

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
    investorsCashList,
    totalDebt,
    cashDebt,
    cashOnHand,
    ownerCash,
    totalAdvancedByOwner,
    totalInventoryPaidFromCash,
    totalCapitalContributions,
    clientDepositsOnUnsold,
    capitalBalances,
    totalCapitalInvested,
    fundedByPrepayments,
    fundedByCash,
    fundedExternally,
    totalSoldCost,
    totalAssets,
    businessValue,
  }
}
