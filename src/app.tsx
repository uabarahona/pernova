import { useState } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth, AuthProvider } from '@/features/auth/use-auth'
import { WorkspaceProvider } from '@/features/workspaces/use-workspace'
import WorkspaceGate from '@/features/workspaces/workspace-gate'
import LoginPage from '@/features/auth/login-page'
import Layout from '@/components/layout'
import DashboardPage from '@/features/dashboard/dashboard-page'
import InventoryPage from '@/features/inventory/inventory-page'
import SalesPage from '@/features/sales/sales-page'
import FinancesPage from '@/features/finances/finances-page'
import { AddEditItemModal, ProductCostsModal, AdjustStockModal } from '@/features/inventory/inventory-forms'
import SaleModal from '@/features/sales/sale-modal'
import { ExpenseModal, PaymentModal, CapitalModal } from '@/features/finances/finances-forms'
import type { InventoryItem } from '@/lib/supabase'
import type { InvestorAccount } from '@/lib/calculations'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute
      retry: 1,
    },
  },
})

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 bg-black rounded flex items-center justify-center">
            <span className="text-white font-bold text-xs">SP</span>
          </div>
          <span className="text-base font-bold">Cargando...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginPage />
  }

  return <>{children}</>
}

function AppRoutes() {
  const navigate = useNavigate()

  // Modal states
  const [showAddEdit, setShowAddEdit] = useState(false)
  const [editItem, setEditItem] = useState<InventoryItem | null>(null)
  const [showCosts, setShowCosts] = useState(false)
  const [costsItem, setCostsItem] = useState<InventoryItem | null>(null)
  const [showAdjust, setShowAdjust] = useState(false)
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null)
  const [showSale, setShowSale] = useState(false)
  const [saleItem, setSaleItem] = useState<InventoryItem | null>(null)
  const [showExpense, setShowExpense] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [paymentInvestor, setPaymentInvestor] = useState<InvestorAccount | null>(null)
  const [showCapital, setShowCapital] = useState(false)

  // Action handlers shared across pages
  const handleAddItem = () => {
    setEditItem(null)
    setShowAddEdit(true)
  }

  const handleEditItem = (item: InventoryItem) => {
    setEditItem(item)
    setShowAddEdit(true)
  }

  const handleViewCosts = (item: InventoryItem) => {
    setCostsItem(item)
    setShowCosts(true)
  }

  const handleAdjustStock = (item: InventoryItem) => {
    setAdjustItem(item)
    setShowAdjust(true)
  }

  const handleSellItem = (item: InventoryItem) => {
    setSaleItem(item)
    setShowSale(true)
  }

  const handlePayInvestor = (investor: InvestorAccount) => {
    setPaymentInvestor(investor)
    setShowPayment(true)
  }

  return (
    <>
      <Routes>
        <Route element={<Layout onAddItem={handleAddItem} onAddCapital={() => setShowCapital(true)} />}>
          <Route
            index
            element={
              <DashboardPage
                onNavigateInventory={() => navigate('/inventory')}
                onEditItem={handleEditItem}
                onViewCosts={handleViewCosts}
                onSellItem={handleSellItem}
                onPayInvestor={handlePayInvestor}
              />
            }
          />
          <Route
            path="inventory"
            element={
              <InventoryPage
                onEditItem={handleEditItem}
                onViewCosts={handleViewCosts}
                onAdjustStock={handleAdjustStock}
                onSellItem={handleSellItem}
              />
            }
          />
          <Route path="sales" element={<SalesPage />} />
          <Route
            path="finances"
            element={<FinancesPage onAddExpense={() => setShowExpense(true)} />}
          />
        </Route>
      </Routes>

      {/* Global Modals */}
      <AddEditItemModal
        open={showAddEdit}
        onOpenChange={setShowAddEdit}
        editItem={editItem}
      />
      <ProductCostsModal
        open={showCosts}
        onOpenChange={setShowCosts}
        item={costsItem}
      />
      <AdjustStockModal
        open={showAdjust}
        onOpenChange={setShowAdjust}
        item={adjustItem}
      />
      <SaleModal
        open={showSale}
        onOpenChange={setShowSale}
        item={saleItem}
      />
      <ExpenseModal
        open={showExpense}
        onOpenChange={setShowExpense}
      />
      <PaymentModal
        open={showPayment}
        onOpenChange={setShowPayment}
        investor={paymentInvestor}
      />
      <CapitalModal
        open={showCapital}
        onOpenChange={setShowCapital}
      />
    </>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AuthGate>
            <WorkspaceProvider>
              <WorkspaceGate>
                <AppRoutes />
              </WorkspaceGate>
            </WorkspaceProvider>
          </AuthGate>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
