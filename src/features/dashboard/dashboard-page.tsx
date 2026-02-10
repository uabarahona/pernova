import { useState } from 'react'
import {
  TrendingUp,
  Info,
  Truck,
  ExternalLink,
  CheckCircle,
  Users,
  Pencil,
  DollarSign,
  X,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStats } from './use-stats'
import { useReceiveItem } from '@/features/inventory/inventory-queries'
import { useAuth } from '@/features/auth/use-auth'
import { formatCurrency } from '@/lib/utils'
import type { InventoryItem } from '@/lib/supabase'
import type { InvestorAccount } from '@/lib/calculations'

interface DashboardPageProps {
  onNavigateInventory: () => void
  onEditItem: (item: InventoryItem) => void
  onViewCosts: (item: InventoryItem) => void
  onSellItem: (item: InventoryItem) => void
  onPayInvestor: (investor: InvestorAccount) => void
}

export default function DashboardPage({
  onNavigateInventory,
  onEditItem,
  onViewCosts,
  onSellItem,
  onPayInvestor,
}: DashboardPageProps) {
  const { stats, inventory, isLoading } = useStats()
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'
  const receiveItem = useReceiveItem()

  const [showCashBreakdown, setShowCashBreakdown] = useState(false)
  const [showProfitBreakdown, setShowProfitBreakdown] = useState(false)
  const [showInvestedBreakdown, setShowInvestedBreakdown] = useState(false)

  const handleReceive = async (item: InventoryItem) => {
    await receiveItem.mutateAsync(item.id)
    onViewCosts(item)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Cargando datos...</div>
      </div>
    )
  }

  const transitItems = inventory.filter((i) => i.status === 'transit')
  const stockItems = inventory.filter((i) => i.status !== 'transit' && i.status !== 'sold')

  return (
    <>
      <div className="grid grid-cols-12 gap-6">
        {/* LEFT COLUMN: FINANCIAL ANALYSIS */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* 1. Net Profit */}
          <Card className="p-5 bg-black text-white border-black relative">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-bold text-sm flex items-center text-gray-200">
                <TrendingUp size={16} className="mr-2" /> Ganancia Total
              </h3>
              <button
                onClick={() => setShowProfitBreakdown(true)}
                className="text-gray-400 hover:text-white transition-colors"
                title="Desglose Ganancia"
              >
                <Info size={16} />
              </button>
            </div>
            <div className="flex items-end space-x-2">
              <p
                className={`text-3xl font-bold ${stats.globalNetProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
              >
                {formatCurrency(stats.globalNetProfit)}
              </p>
            </div>
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-800">
              <span className="text-[10px] text-gray-400">Margen Global:</span>
              <span className="text-xs font-bold text-white bg-gray-800 px-2 py-0.5 rounded">
                {stats.globalMarginPercent.toFixed(1)}%
              </span>
            </div>
          </Card>

          {/* 2. Cash Flow */}
          <Card className="p-5 border-l-4 border-l-blue-500 relative">
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-bold text-sm text-gray-900">Dinero Disponible</h3>
              <button
                onClick={() => setShowCashBreakdown(true)}
                className="text-gray-400 hover:text-blue-600 transition-colors"
              >
                <Info size={16} />
              </button>
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-2">
              {formatCurrency(stats.cashOnHand)}
            </p>
            <div className="text-xs text-gray-500 space-y-1">
              <div className="flex justify-between">
                <span>Ventas Totales:</span>
                <span className="text-emerald-600 font-medium">+{stats.totalSales}</span>
              </div>
              {stats.totalCapitalContributions > 0 && (
                <div className="flex justify-between">
                  <span>Capital Aportado:</span>
                  <span className="text-emerald-600 font-medium">+{stats.totalCapitalContributions}</span>
                </div>
              )}
              {stats.netPrepaymentSurplus > 0 && (
                <div className="flex justify-between">
                  <span>Excedente Prepagos:</span>
                  <span className="text-emerald-600 font-medium">+{stats.netPrepaymentSurplus}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Gastos Operativos:</span>
                <span className="text-red-500">-{stats.operationalExpenses}</span>
              </div>
              <div className="flex justify-between">
                <span>Gastos Personales:</span>
                <span className="text-red-500">-{stats.personalExpenses}</span>
              </div>
              <div className="flex justify-between">
                <span>Compras desde Caja:</span>
                <span className="text-red-500">-{stats.totalInventoryPaidFromCash}</span>
              </div>
            </div>
          </Card>

          {/* 3. Capital Total */}
          <Card className="p-5 border-l-4 border-l-orange-500 relative">
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-bold text-sm text-gray-900">Capital Total</h3>
              <button
                onClick={() => setShowInvestedBreakdown(true)}
                className="text-gray-400 hover:text-orange-600 transition-colors"
              >
                <Info size={16} />
              </button>
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-1">
              {formatCurrency(stats.totalCapitalInvested + stats.globalNetProfit + stats.netPrepaymentSurplus)}
            </p>
            <p className="text-xs text-gray-400 mb-2">Inversión + Ganancias</p>
            <div className="text-xs text-gray-500 space-y-1 pt-2 border-t border-gray-100">
              <div className="flex justify-between">
                <span>Inversión:</span>
                <span className="font-medium text-gray-700">{formatCurrency(stats.totalCapitalInvested)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ganancia:</span>
                <span className={`font-medium ${stats.globalNetProfit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {stats.globalNetProfit >= 0 ? '+' : ''}{formatCurrency(stats.globalNetProfit)}
                </span>
              </div>
              {stats.netPrepaymentSurplus > 0 && (
                <div className="flex justify-between">
                  <span>Excedente Prepagos:</span>
                  <span className="font-medium text-amber-600">+{formatCurrency(stats.netPrepaymentSurplus)}</span>
                </div>
              )}
              {stats.activeStockValue > 0 && (
                <div className="flex justify-between pt-1 border-t border-gray-50">
                  <span>Activo (stock/tránsito):</span>
                  <span className="font-bold text-orange-600">{formatCurrency(stats.activeStockValue)}</span>
                </div>
              )}
            </div>
          </Card>

          {/* 4. Investor Debt */}
          <Card className="p-5 border-l-4 border-l-purple-500">
            <h3 className="font-bold text-sm mb-1 text-gray-900">Deuda Total Inversores</h3>
            <p className="text-2xl font-bold text-purple-700 mb-1">
              {formatCurrency(stats.totalDebt)}
            </p>
            <p className="text-xs text-gray-400">Capital + Ganancias Pendientes</p>
            {stats.cashDebt > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center">
                <span className="text-[10px] text-gray-500">Listo para pagar (en caja):</span>
                <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                  {formatCurrency(stats.cashDebt)}
                </span>
              </div>
            )}
          </Card>

          {/* 5. Expense Summary */}
          <Card className="p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 font-bold text-xs text-gray-500">
              RESUMEN GASTOS
            </div>
            <div className="p-5 grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-gray-400">Operativos</span>
                <p className="text-lg font-bold text-gray-800">
                  Bs {stats.operationalExpenses}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-400">Personales</span>
                <p className="text-lg font-bold text-gray-800">
                  Bs {stats.personalExpenses}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* Transit Items */}
          {transitItems.length > 0 && (
            <Card className="p-0 overflow-hidden border-orange-100 shadow-sm">
              <div className="px-4 py-2 bg-orange-50 border-b border-orange-100 flex items-center justify-between text-orange-800">
                <div className="flex items-center">
                  <Truck size={14} className="mr-2" />
                  <span className="text-xs font-bold uppercase">En Camino</span>
                </div>
                <span className="text-[10px] bg-orange-100 px-2 py-0.5 rounded-full">
                  {transitItems.length} items
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {transitItems.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between hover:bg-orange-50/20 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 rounded-full bg-orange-400" />
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-bold text-gray-900">{item.name}</p>
                          {item.investor !== ownerName && (
                            <Badge color="purple" className="text-[9px] px-1 py-0">
                              {item.investor}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{item.brand}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {item.tracking && (
                        <a
                          href={item.tracking}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-xs flex items-center bg-blue-50 px-2 py-1 rounded"
                        >
                          UPS <ExternalLink size={10} className="ml-1" />
                        </a>
                      )}
                      <Button
                        size="sm"
                        variant="success"
                        className="px-2"
                        onClick={() => handleReceive(item)}
                        disabled={receiveItem.isPending}
                      >
                        <CheckCircle size={14} />
                        Recibir & Gastos
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Available Stock Table */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-xs uppercase text-gray-500">Stock Disponible</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={onNavigateInventory}
                className="text-xs"
              >
                Ver Todo
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white text-gray-400 border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-2 text-[10px] uppercase font-semibold">Perfume</th>
                    <th className="px-4 py-2 text-[10px] uppercase font-semibold">
                      Costo Total
                    </th>
                    <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                      Restante
                    </th>
                    <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {stockItems.map((item) => {
                    const totalCost =
                      item.base_cost +
                      (item.extra_costs?.reduce((a, b) => a + b.amount, 0) || 0)
                    return (
                      <tr key={item.id} className="hover:bg-gray-50 group">
                        <td className="px-4 py-2">
                          <p className="text-sm font-medium text-gray-900">{item.name}</p>
                          <div className="flex items-center space-x-1">
                            <span className="text-[10px] text-gray-500">{item.brand}</span>
                            {item.investor !== ownerName && (
                              <Badge
                                color="purple"
                                className="px-1 text-[9px] py-0"
                              >
                                {item.investor}
                              </Badge>
                            )}
                            {item.client_prepayment > 0 && (
                              <Badge
                                color="yellow"
                                className="px-1 text-[9px] py-0"
                              >
                                Prepago: Bs {item.client_prepayment}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <span className="text-xs font-bold text-gray-700">
                            Bs {totalCost}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right">
                          <span
                            className={`text-sm font-bold ${item.remaining < item.capacity * 0.2 ? 'text-red-500' : 'text-gray-700'}`}
                          >
                            {item.remaining} ml
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right">
                          <div className="flex justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => onEditItem(item)}
                              className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-200 rounded"
                              title="Editar"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => onViewCosts(item)}
                              className="p-1.5 text-gray-400 hover:text-blue-600"
                            >
                              <DollarSign size={14} />
                            </button>
                            <button
                              onClick={() => onSellItem(item)}
                              className="p-1.5 bg-black text-white rounded shadow-sm text-xs px-3"
                            >
                              Vender
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {stockItems.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">
                        No hay productos en stock.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Investor Accounts */}
          <Card className="overflow-hidden border-purple-100">
            <div className="p-4 bg-purple-50 border-b border-purple-100 flex justify-between items-center">
              <h3 className="font-bold text-sm text-purple-900 flex items-center">
                <Users size={16} className="mr-2" /> Cuentas Inversores
              </h3>
            </div>
            <div className="divide-y divide-purple-50">
              {stats.investorsList.length > 0 ? (
                stats.investorsList.map((inv) => (
                  <div key={inv.name} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm">{inv.name}</span>
                        <Badge color="purple">
                          Deuda: Bs {Math.round(inv.totalOwed)}
                        </Badge>
                      </div>
                      <div className="flex space-x-3 mt-1 text-xs text-gray-500">
                        <span>Cap: {Math.round(inv.capital)}</span>
                        <span>Gan: {Math.round(inv.profit)}</span>
                        <span>Pag: -{Math.round(inv.paid)}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="text-xs"
                      onClick={() => onPayInvestor(inv)}
                    >
                      Pagar
                    </Button>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-gray-400">
                  No hay deudas con terceros.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Cash Breakdown Dialog */}
      <Dialog open={showCashBreakdown} onOpenChange={setShowCashBreakdown}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="flex flex-row justify-between items-center">
            <DialogTitle className="text-gray-800">Desglose de Caja</DialogTitle>
            <button
              onClick={() => setShowCashBreakdown(false)}
              className="text-gray-400 hover:text-black"
            >
              <X size={18} />
            </button>
          </DialogHeader>
          <div className="p-5 space-y-4">
            {/* Big number: total physical cash */}
            <div className="text-center pb-4 border-b border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">TOTAL FÍSICO EN CAJA</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.cashOnHand)}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">Dinero real disponible</p>
            </div>

            {/* Breakdown: inflows and outflows */}
            <div className="space-y-1.5">
              <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Cómo se compone</p>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Ventas Totales</span>
                <span className="text-emerald-600 font-medium">+{formatCurrency(stats.totalSales)}</span>
              </div>
              {stats.totalCapitalContributions > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Capital Aportado</span>
                  <span className="text-emerald-600 font-medium">+{formatCurrency(stats.totalCapitalContributions)}</span>
                </div>
              )}
              {stats.netPrepaymentSurplus > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Excedente Prepagos</span>
                  <span className="text-emerald-600 font-medium">+{formatCurrency(stats.netPrepaymentSurplus)}</span>
                </div>
              )}
              {stats.operationalExpenses > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Gastos Operativos</span>
                  <span className="text-red-500">-{formatCurrency(stats.operationalExpenses)}</span>
                </div>
              )}
              {stats.personalExpenses > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Gastos Personales</span>
                  <span className="text-red-500">-{formatCurrency(stats.personalExpenses)}</span>
                </div>
              )}
              {stats.totalInventoryPaidFromCash > 0 && (
                <div
                  className="flex justify-between text-xs cursor-pointer hover:bg-gray-50 rounded px-1 -mx-1 py-0.5 group/cash"
                  onClick={() => { setShowCashBreakdown(false); onNavigateInventory() }}
                  title="Ver detalle en Inventario"
                >
                  <span className="text-gray-500 group-hover/cash:text-blue-600 flex items-center">
                    Compras desde Caja <ExternalLink size={10} className="ml-1 opacity-0 group-hover/cash:opacity-100" />
                  </span>
                  <span className="text-red-500">-{formatCurrency(stats.totalInventoryPaidFromCash)}</span>
                </div>
              )}
              {stats.totalAdvancedByOwner > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Adelantos (costos extras)</span>
                  <span className="text-red-500">-{formatCurrency(stats.totalAdvancedByOwner)}</span>
                </div>
              )}
            </div>

            {/* Your money vs investor money */}
            <div className="pt-3 border-t border-gray-100 space-y-2">
              <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-emerald-800">Tuyo para reinvertir</p>
                    <p className="text-[10px] text-emerald-600">Libre de compromisos</p>
                  </div>
                  <span className={`text-lg font-bold ${stats.ownerCash >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {formatCurrency(stats.ownerCash)}
                  </span>
                </div>
              </div>
              {stats.investorsCashList.filter(i => i.totalOwed > 0).length > 0 && (
                <div className="bg-purple-50 rounded-lg p-3 border border-purple-100 space-y-2">
                  <p className="text-xs font-bold text-purple-800">De inversores en caja</p>
                  {stats.investorsCashList.filter(i => i.totalOwed > 0).map(inv => (
                    <div key={inv.name} className="flex justify-between items-center text-xs">
                      <span className="text-purple-700">{inv.name}</span>
                      <span className="font-bold text-purple-600">{formatCurrency(inv.totalOwed)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profit Breakdown Dialog */}
      <Dialog open={showProfitBreakdown} onOpenChange={setShowProfitBreakdown}>
        <DialogContent className="max-w-xs">
          <DialogHeader className="flex flex-row justify-between items-center">
            <DialogTitle className="text-gray-800">Desglose de Ganancias</DialogTitle>
            <button
              onClick={() => setShowProfitBreakdown(false)}
              className="text-gray-400 hover:text-black"
            >
              <X size={18} />
            </button>
          </DialogHeader>
          <div className="p-5 space-y-4">
            <div className="text-center pb-4 border-b border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">
                GANANCIA GLOBAL NEGOCIO
              </p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.globalNetProfit)}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">
                Total ganado por todos los socios
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-sm font-bold text-purple-700">Ganancia Inversores</p>
                <span className="font-medium text-gray-600">
                  {formatCurrency(stats.globalNetProfit - stats.ownerNetProfit)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200">
                <p className="text-sm font-bold text-emerald-700">Tu Ganancia Neta</p>
                <span className="font-bold text-emerald-600 text-lg">
                  {formatCurrency(stats.ownerNetProfit)}
                </span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Investment Breakdown Dialog */}
      <Dialog open={showInvestedBreakdown} onOpenChange={setShowInvestedBreakdown}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="flex flex-row justify-between items-center">
            <DialogTitle className="text-gray-800">Desglose de Capital</DialogTitle>
            <button
              onClick={() => setShowInvestedBreakdown(false)}
              className="text-gray-400 hover:text-black"
            >
              <X size={18} />
            </button>
          </DialogHeader>
          <div className="p-5 space-y-4">
            {/* Big number */}
            <div className="text-center pb-4 border-b border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">
                CAPITAL TOTAL INVERTIDO
              </p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalCapitalInvested)}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">En todos los productos (incluye vendidos)</p>
            </div>

            {/* How it was funded */}
            <div className="space-y-1.5">
              <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">De dónde salió el dinero</p>
              {stats.fundedByPrepayments > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Pagado por Clientes (prepagos)</span>
                  <span className="text-amber-600 font-medium">{formatCurrency(stats.fundedByPrepayments)}</span>
                </div>
              )}
              {stats.fundedByCash > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Desde Caja del Negocio</span>
                  <span className="text-blue-600 font-medium">{formatCurrency(stats.fundedByCash)}</span>
                </div>
              )}
              {stats.fundedExternally > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Capital Nuevo (externo)</span>
                  <span className="text-gray-700 font-medium">{formatCurrency(stats.fundedExternally)}</span>
                </div>
              )}
            </div>

            {/* Status breakdown */}
            <div className="space-y-2 pt-3 border-t border-gray-100">
              <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Estado del capital</p>
              <div className="bg-orange-50 rounded-lg p-3 border border-orange-100">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-orange-800">Activo (stock + tránsito)</p>
                  </div>
                  <span className="text-lg font-bold text-orange-600">
                    {formatCurrency(stats.activeStockValue)}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-orange-600 mt-1">
                  <span>Tuyo: {formatCurrency(stats.ownerInvestedActive)}</span>
                  <span>Terceros: {formatCurrency(stats.othersInvestedActive)}</span>
                </div>
              </div>
              {stats.totalSoldCost > 0 && (
                <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold text-emerald-800">Recuperado (vendido)</p>
                    <span className="text-lg font-bold text-emerald-600">
                      {formatCurrency(stats.totalSoldCost)}
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-600 mt-0.5">
                    + {formatCurrency(stats.totalSales - stats.totalSoldCost)} ganancia generada
                  </p>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
