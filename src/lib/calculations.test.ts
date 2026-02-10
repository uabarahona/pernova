import { describe, it, expect } from 'vitest'
import { calculateStats } from './calculations'
import type { InventoryItem, SaleRow, ExpenseRow, InvestorPaymentRow, CapitalContributionRow } from './supabase'

// --- Helpers to build minimal test data ---

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    workspace_id: 'w1',
    name: 'Test Perfume',
    brand: 'Brand',
    base_cost: 1000,
    paid_from_cash: 0,
    price: 0,
    status: 'transit',
    type: 'whole',
    capacity: 100,
    remaining: 100,
    tracking: null,
    investor: 'owner',
    profit_split_owner: 100,
    profit_split_investor: 0,
    client_prepayment: 0,
    client_name: null,
    expected_sell_price: 0,
    deposit_funded_purchase: true,
    created_at: '2025-01-01',
    updated_at: '2025-01-01',
    extra_costs: [],
    ...overrides,
  }
}

function makeSale(overrides: Partial<SaleRow> = {}): SaleRow {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    workspace_id: 'w1',
    item_id: null,
    item_name: 'Test Perfume',
    date: '2025-01-15',
    type: 'whole',
    decant_size: null,
    price: 2000,
    cost: 1000,
    profit: 1000,
    investor: 'owner',
    split_owner_bs: 1000,
    split_investor_bs: 0,
    created_at: '2025-01-15',
    updated_at: '2025-01-15',
    deleted_at: null,
    ...overrides,
  }
}

function makeExpense(overrides: Partial<ExpenseRow> = {}): ExpenseRow {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    workspace_id: 'w1',
    description: 'Test expense',
    amount: 0,
    category: 'operational',
    date: '2025-01-10',
    created_at: '2025-01-10',
    ...overrides,
  }
}

function makePayment(overrides: Partial<InvestorPaymentRow> = {}): InvestorPaymentRow {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    workspace_id: 'w1',
    investor: 'investor1',
    amount: 0,
    date: '2025-01-20',
    note: null,
    created_at: '2025-01-20',
    updated_at: '2025-01-20',
    deleted_at: null,
    ...overrides,
  }
}

function makeCapital(overrides: Partial<CapitalContributionRow> = {}): CapitalContributionRow {
  return {
    id: crypto.randomUUID(),
    user_id: 'u1',
    workspace_id: 'w1',
    investor: 'owner',
    amount: 0,
    date: '2025-01-01',
    note: null,
    created_at: '2025-01-01',
    ...overrides,
  }
}

// --- Tests ---

describe('calculateStats', () => {
  const OWNER = 'owner'

  describe('Scenario 1: All items bought with new money, all sold', () => {
    // P1: cost 1000, sold 2000
    // P2: cost 2000, sold 3000
    // P3: cost 5000, prepay 4500, sold 6000
    const inventory = [
      makeItem({ name: 'P1', base_cost: 1000, status: 'sold', investor: OWNER }),
      makeItem({ name: 'P2', base_cost: 2000, status: 'sold', investor: OWNER }),
      makeItem({ name: 'P3', base_cost: 5000, status: 'sold', investor: OWNER, client_prepayment: 4500 }),
    ]
    const sales = [
      makeSale({ item_name: 'P1', price: 2000, cost: 1000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
      makeSale({ item_name: 'P2', price: 3000, cost: 2000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
      makeSale({ item_name: 'P3', price: 6000, cost: 5000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
    ]

    it('cashOnHand equals totalSales (no expenses, no cash purchases)', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.cashOnHand).toBe(11000) // 2000 + 3000 + 6000
    })

    it('totalSales = sum of all sale prices', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.totalSales).toBe(11000)
    })

    it('globalNetProfit = total profit from all sales', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.globalNetProfit).toBe(3000) // 1000 + 1000 + 1000
    })

    it('totalCapitalInvested excludes recycled cash', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // All bought with new money (paid_from_cash = 0), so all cost is new capital
      expect(stats.totalCapitalInvested).toBe(8000) // 1000 + 2000 + 5000
    })

    it('capital + profit = cashOnHand when all sold, no expenses', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.totalCapitalInvested + stats.globalNetProfit + stats.clientDepositsOnUnsold).toBe(stats.cashOnHand)
    })
  })

  describe('Scenario 2: Prepay surplus on unsold item', () => {
    // P4: cost 3000, prepay 3500, still in transit → surplus = 500
    const inventory = [
      makeItem({ name: 'P4', base_cost: 3000, status: 'transit', client_prepayment: 3500, investor: OWNER }),
    ]

    it('clientDepositsOnUnsold = prepay - cost for unsold items (funded=true)', () => {
      const stats = calculateStats(inventory, [], [], [], OWNER)
      expect(stats.clientDepositsOnUnsold).toBe(500)
    })

    it('cashOnHand includes prepay surplus', () => {
      const stats = calculateStats(inventory, [], [], [], OWNER)
      expect(stats.cashOnHand).toBe(500) // only the surplus is cash
    })

    it('no surplus counted for sold items', () => {
      const soldItem = makeItem({ name: 'P4', base_cost: 3000, status: 'sold', client_prepayment: 3500, investor: OWNER })
      const sale = makeSale({ price: 4000, cost: 3000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 })
      const stats = calculateStats([soldItem], [sale], [], [], OWNER)
      expect(stats.clientDepositsOnUnsold).toBe(0) // surplus only for unsold
      expect(stats.cashOnHand).toBe(4000) // just the sale price
    })
  })

  describe('Scenario 3: Item bought with cash from business (reinvestment)', () => {
    // Previous sales already generated cash. New item bought partly from cash.
    // P5: cost 5000, prepay 2000, paidFromCash 3000
    const inventory = [
      makeItem({ name: 'P1', base_cost: 1000, status: 'sold', investor: OWNER }),
      makeItem({ name: 'P5', base_cost: 5000, status: 'transit', investor: OWNER, client_prepayment: 2000, paid_from_cash: 3000 }),
    ]
    const sales = [
      makeSale({ price: 2000, cost: 1000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
    ]

    it('totalCapitalInvested does NOT count recycled cash', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // P1: 1000 (new), P5: 5000 - 3000 (from cash) = 2000 new
      expect(stats.totalCapitalInvested).toBe(3000) // 1000 + 2000
    })

    it('cashOnHand deducts paid_from_cash', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // Sales: 2000, minus compras desde caja: 3000 => but also no surplus (prepay 2000 < cost 5000)
      expect(stats.cashOnHand).toBe(2000 - 3000) // -1000
    })

    it('fundedByCash tracks the reinvested amount', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.fundedByCash).toBe(3000)
    })
  })

  describe('Scenario 4: Investor items with profit split', () => {
    const inventory = [
      makeItem({ name: 'InvItem', base_cost: 2000, status: 'sold', investor: 'Sebastian', profit_split_owner: 70, profit_split_investor: 30 }),
    ]
    const sales = [
      makeSale({ price: 3000, cost: 2000, profit: 1000, investor: 'Sebastian', split_owner_bs: 700, split_investor_bs: 300 }),
    ]

    it('ownerNetProfit only includes owner split', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.ownerNetProfit).toBe(700)
    })

    it('globalNetProfit includes total profit', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.globalNetProfit).toBe(1000)
    })

    it('investor appears in investorsList with correct debt', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      const seb = stats.investorsList.find((i) => i.name === 'Sebastian')
      expect(seb).toBeDefined()
      expect(seb!.capital).toBe(2000)
      expect(seb!.profit).toBe(300)
      expect(seb!.totalOwed).toBe(2300) // capital + profit - 0 paid
    })

    it('paying investor reduces debt', () => {
      const payment = makePayment({ investor: 'Sebastian', amount: 1000 })
      const stats = calculateStats(inventory, sales, [], [payment], OWNER)
      const seb = stats.investorsList.find((i) => i.name === 'Sebastian')
      expect(seb!.totalOwed).toBe(1300) // 2300 - 1000
    })
  })

  describe('Scenario 5: Expenses reduce cash and profit', () => {
    const inventory = [
      makeItem({ name: 'P1', base_cost: 1000, status: 'sold', investor: OWNER }),
    ]
    const sales = [
      makeSale({ price: 2000, cost: 1000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
    ]
    const opExpense = makeExpense({ amount: 200, category: 'operational' })
    const persExpense = makeExpense({ amount: 100, category: 'personal' })

    it('operational expenses reduce globalNetProfit', () => {
      const stats = calculateStats(inventory, sales, [opExpense], [], OWNER)
      expect(stats.globalNetProfit).toBe(800) // 1000 - 200
    })

    it('personal expenses do NOT reduce profit but reduce cash', () => {
      const stats = calculateStats(inventory, sales, [persExpense], [], OWNER)
      expect(stats.globalNetProfit).toBe(1000) // unchanged
      expect(stats.cashOnHand).toBe(1900) // 2000 - 100
    })

    it('both expenses reduce cash', () => {
      const stats = calculateStats(inventory, sales, [opExpense, persExpense], [], OWNER)
      expect(stats.cashOnHand).toBe(1700) // 2000 - 200 - 100
    })
  })

  describe('Scenario 6: Capital contributions', () => {
    it('capital contributions add to cash', () => {
      const capital = makeCapital({ investor: 'investor1', amount: 5000 })
      const stats = calculateStats([], [], [], [], OWNER, [capital])
      expect(stats.cashOnHand).toBe(5000)
      expect(stats.totalCapitalContributions).toBe(5000)
    })

    it('unspent capital shows as investor debt', () => {
      const capital = makeCapital({ investor: 'investor1', amount: 5000 })
      const stats = calculateStats([], [], [], [], OWNER, [capital])
      const inv = stats.investorsList.find((i) => i.name === 'investor1')
      expect(inv).toBeDefined()
      expect(inv!.totalOwed).toBe(5000)
    })

    it('spent capital reduces available but stays as debt via sold items', () => {
      const capital = makeCapital({ investor: 'investor1', amount: 5000 })
      const item = makeItem({ base_cost: 3000, status: 'sold', investor: 'investor1', paid_from_cash: 3000, profit_split_owner: 70, profit_split_investor: 30 })
      const sale = makeSale({ price: 4000, cost: 3000, profit: 1000, investor: 'investor1', split_owner_bs: 700, split_investor_bs: 300 })
      const stats = calculateStats([item], [sale], [], [], OWNER, [capital])
      // Unspent = 5000 - 3000 = 2000 still in cash from contribution
      // Sold item: capital 3000 + profit 300 from sale
      const inv = stats.investorsList.find((i) => i.name === 'investor1')
      expect(inv!.totalOwed).toBe(5300) // 2000 unspent + 3000 sold capital + 300 profit
    })
  })

  describe('Scenario 7: Full scenario reconciliation', () => {
    // The exact test case from user:
    // P1: cost 1000, sold 2000 (new money)
    // P2: cost 2000, sold 3000 (new money, investor Sebastian)
    // P3: cost 5000, prepay 4500, sold 6000 (new money)
    // P4: cost 3000, prepay 3500, sold 4000 (new money)
    // P5: cost 5000, prepay 2000, in transit, paid_from_cash 3000
    const inventory = [
      makeItem({ name: 'P1', base_cost: 1000, status: 'sold', investor: OWNER }),
      makeItem({ name: 'P2', base_cost: 2000, status: 'sold', investor: 'Sebastian', profit_split_owner: 70, profit_split_investor: 30 }),
      makeItem({ name: 'P3', base_cost: 5000, status: 'sold', investor: OWNER, client_prepayment: 4500 }),
      makeItem({ name: 'P4', base_cost: 3000, status: 'sold', investor: OWNER, client_prepayment: 3500 }),
      makeItem({ name: 'P5', base_cost: 5000, status: 'transit', investor: OWNER, client_prepayment: 2000, paid_from_cash: 3000 }),
    ]
    const sales = [
      makeSale({ item_name: 'P1', price: 2000, cost: 1000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
      makeSale({ item_name: 'P2', price: 3000, cost: 2000, profit: 1000, investor: 'Sebastian', split_owner_bs: 700, split_investor_bs: 300 }),
      makeSale({ item_name: 'P3', price: 6000, cost: 5000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
      makeSale({ item_name: 'P4', price: 4000, cost: 3000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
    ]

    it('cashOnHand = sales - compras desde caja', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // Sales: 2000 + 3000 + 6000 + 4000 = 15000
      // Compras desde caja: 3000
      // Cash = 15000 - 3000 = 12000
      expect(stats.cashOnHand).toBe(12000)
    })

    it('totalCapitalInvested excludes recycled cash', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // P1: 1000, P2: 2000, P3: 5000, P4: 3000, P5: 5000 - 3000 = 2000
      expect(stats.totalCapitalInvested).toBe(13000)
    })

    it('capital + profit + surplus - active = cashOnHand', () => {
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // Capital (new money): 13000
      // Profit: 4000 (1000+1000+1000+1000)
      // Surplus: 0 (P5 prepay 2000 < cost 5000)
      // Active stock: 5000 (P5 in transit)
      // But active stock was partly paid from cash (3000) and partly new money
      // cashOnHand = 13000 + 4000 + 0 - 5000 = 12000? Let's check via formula:
      // cashOnHand = totalSales + surplus - expenses - paid - advanced - paidFromCash
      // = 15000 + 0 - 0 - 0 - 0 - 3000 = 12000 ✓
      expect(stats.cashOnHand).toBe(12000)
    })
  })

  describe('Scenario 8: Empty data', () => {
    it('returns zeros with no data', () => {
      const stats = calculateStats([], [], [], [], OWNER)
      expect(stats.cashOnHand).toBe(0)
      expect(stats.totalSales).toBe(0)
      expect(stats.globalNetProfit).toBe(0)
      expect(stats.totalCapitalInvested).toBe(0)
      expect(stats.activeStockValue).toBe(0)
      expect(stats.totalDebt).toBe(0)
      expect(stats.totalAssets).toBe(0)
      expect(stats.businessValue).toBe(0)
    })
  })

  describe('Scenario 9: Valor del Negocio (businessValue)', () => {
    it('businessValue = cash + inventory (no debt subtracted)', () => {
      const inventory = [
        makeItem({ name: 'P1', base_cost: 5000, status: 'transit', investor: OWNER }),
      ]
      const sale = makeSale({ price: 12000, cost: 8000, profit: 4000, investor: OWNER, split_owner_bs: 4000, split_investor_bs: 0 })
      const stats = calculateStats(inventory, [sale], [], [], OWNER)
      expect(stats.totalAssets).toBe(12000 + 5000) // cash + inventory
      expect(stats.businessValue).toBe(17000) // no debt subtracted
    })

    it('businessValue does NOT subtract investor debt', () => {
      const inventory = [
        makeItem({ base_cost: 2000, status: 'sold', investor: 'Sebastian', profit_split_owner: 70, profit_split_investor: 30 }),
      ]
      const sales = [
        makeSale({ price: 3000, cost: 2000, profit: 1000, investor: 'Sebastian', split_owner_bs: 700, split_investor_bs: 300 }),
      ]
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      // Assets: cash 3000, inventory 0 → 3000
      // Debt: Sebastian 2000 cap + 300 profit = 2300
      expect(stats.totalAssets).toBe(3000)
      expect(stats.businessValue).toBe(3000) // NOT 700
    })

    it('full user scenario: prepays, cash purchases, investors', () => {
      const inventory = [
        makeItem({ name: 'P1', base_cost: 1000, status: 'sold', investor: OWNER }),
        makeItem({ name: 'P2', base_cost: 2000, status: 'sold', investor: 'Sebastian', profit_split_owner: 70, profit_split_investor: 30 }),
        makeItem({ name: 'P3', base_cost: 5000, status: 'sold', investor: OWNER, client_prepayment: 4500 }),
        makeItem({ name: 'P4', base_cost: 3000, status: 'sold', investor: OWNER, client_prepayment: 3500 }),
        makeItem({ name: 'P5', base_cost: 5000, status: 'transit', investor: OWNER, client_prepayment: 2000, paid_from_cash: 3000 }),
      ]
      const sales = [
        makeSale({ price: 2000, cost: 1000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
        makeSale({ price: 3000, cost: 2000, profit: 1000, investor: 'Sebastian', split_owner_bs: 700, split_investor_bs: 300 }),
        makeSale({ price: 6000, cost: 5000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
        makeSale({ price: 4000, cost: 3000, profit: 1000, investor: OWNER, split_owner_bs: 1000, split_investor_bs: 0 }),
      ]
      const stats = calculateStats(inventory, sales, [], [], OWNER)
      expect(stats.cashOnHand).toBe(12000)
      expect(stats.activeStockValue).toBe(5000)
      expect(stats.totalAssets).toBe(17000)
      expect(stats.totalDebt).toBe(2300)
      expect(stats.businessValue).toBe(17000) // totalAssets, NOT 14700
    })
  })

  describe('Scenario 10: Deposit post-purchase (Imagination case)', () => {
    // Item bought from pocket (new money), client deposits LATER → deposit_funded_purchase = false
    // Full deposit is cash in box
    it('deposit_funded_purchase=false → full deposit counts as cash', () => {
      const item = makeItem({
        name: 'Imagination',
        base_cost: 4542,
        status: 'stock',
        investor: OWNER,
        client_prepayment: 3800,
        deposit_funded_purchase: false,
      })
      const stats = calculateStats([item], [], [], [], OWNER)
      expect(stats.clientDepositsOnUnsold).toBe(3800)
      expect(stats.cashOnHand).toBe(3800)
    })

    it('deposit_funded_purchase=true → only surplus counts (default behavior)', () => {
      const item = makeItem({
        name: 'Imagination',
        base_cost: 4542,
        status: 'stock',
        investor: OWNER,
        client_prepayment: 3800,
        deposit_funded_purchase: true,
      })
      const stats = calculateStats([item], [], [], [], OWNER)
      expect(stats.clientDepositsOnUnsold).toBe(0) // 3800 < 4542 → no surplus
      expect(stats.cashOnHand).toBe(0)
    })

    it('after selling, deposit stops counting separately, totalSales takes over', () => {
      const item = makeItem({
        name: 'Imagination',
        base_cost: 4542,
        status: 'sold',
        investor: OWNER,
        client_prepayment: 3800,
        deposit_funded_purchase: false,
      })
      const sale = makeSale({
        item_name: 'Imagination',
        price: 6300,
        cost: 4542,
        profit: 1758,
        investor: OWNER,
        split_owner_bs: 1758,
        split_investor_bs: 0,
      })
      const stats = calculateStats([item], [sale], [], [], OWNER)
      expect(stats.clientDepositsOnUnsold).toBe(0) // sold → no longer unsold
      expect(stats.cashOnHand).toBe(6300) // full sale price
    })

    it('businessValue includes deposit on unsold item', () => {
      const item = makeItem({
        name: 'Imagination',
        base_cost: 4542,
        status: 'stock',
        investor: OWNER,
        client_prepayment: 3800,
        deposit_funded_purchase: false,
      })
      const stats = calculateStats([item], [], [], [], OWNER)
      // Cash: 3800 (full deposit), Inventory: 4542
      expect(stats.cashOnHand).toBe(3800)
      expect(stats.activeStockValue).toBe(4542)
      expect(stats.businessValue).toBe(3800 + 4542) // 8342
    })
  })
})
