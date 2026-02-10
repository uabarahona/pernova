import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Pencil, DollarSign, Scale, CheckCircle, Package, Truck, ShoppingBag } from 'lucide-react'
import { useInventory } from './inventory-queries'
import { useAuth } from '@/features/auth/use-auth'
import { formatCurrency } from '@/lib/utils'
import type { InventoryItem } from '@/lib/supabase'

type StatusFilter = 'all' | 'stock' | 'sold' | 'transit'

interface InventoryPageProps {
  onEditItem: (item: InventoryItem) => void
  onViewCosts: (item: InventoryItem) => void
  onAdjustStock: (item: InventoryItem) => void
  onSellItem: (item: InventoryItem) => void
  initialFilter?: StatusFilter
}

export default function InventoryPage({
  onEditItem,
  onViewCosts,
  onAdjustStock,
  onSellItem,
  initialFilter = 'all',
}: InventoryPageProps) {
  const { data: inventory = [], isLoading } = useInventory()
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'
  const [filter, setFilter] = useState<StatusFilter>(initialFilter)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Cargando inventario...</div>
      </div>
    )
  }

  if (inventory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
        <p className="text-sm">No hay productos en inventario.</p>
        <p className="text-xs mt-1">Agrega tu primera inversión con el botón superior.</p>
      </div>
    )
  }

  const filtered = inventory.filter((item) => {
    if (filter === 'all') return true
    if (filter === 'stock') return item.status !== 'sold' && item.status !== 'transit'
    return item.status === filter
  })

  const counts = {
    all: inventory.length,
    stock: inventory.filter((i) => i.status !== 'sold' && i.status !== 'transit').length,
    sold: inventory.filter((i) => i.status === 'sold').length,
    transit: inventory.filter((i) => i.status === 'transit').length,
  }

  const filterTabs: { key: StatusFilter; label: string; icon: React.ReactNode }[] = [
    { key: 'all', label: 'Todo', icon: <Package size={14} /> },
    { key: 'stock', label: 'En Stock', icon: <ShoppingBag size={14} /> },
    { key: 'sold', label: 'Vendido', icon: <CheckCircle size={14} /> },
    { key: 'transit', label: 'En Tránsito', icon: <Truck size={14} /> },
  ]

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              filter === tab.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span className={`text-[10px] ml-1 ${filter === tab.key ? 'text-gray-500' : 'text-gray-400'}`}>
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((item) => {
          const totalCost = item.base_cost + (item.extra_costs?.reduce((a, b) => a + b.amount, 0) || 0)
          const isSold = item.status === 'sold'
          const isTransit = item.status === 'transit'

          return (
            <Card
              key={item.id}
              className={`p-3 relative group hover:shadow-md transition-shadow flex flex-col h-full ${
                isSold ? 'bg-emerald-50/50 border-emerald-200' : isTransit ? 'bg-orange-50/50 border-orange-200' : ''
              }`}
            >
              {/* Status banner for sold/transit */}
              {isSold && (
                <div className="flex items-center space-x-1 mb-2 text-[10px] text-emerald-700 bg-emerald-100 rounded px-2 py-0.5 w-fit font-bold uppercase">
                  <CheckCircle size={10} />
                  <span>Vendido</span>
                  {item.price > 0 && <span>· {formatCurrency(item.price)}</span>}
                </div>
              )}
              {isTransit && (
                <div className="flex items-center space-x-1 mb-2 text-[10px] text-orange-700 bg-orange-100 rounded px-2 py-0.5 w-fit font-bold uppercase">
                  <Truck size={10} />
                  <span>En Tránsito</span>
                </div>
              )}

              <div className="flex justify-between items-start mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-0.5">
                    <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider truncate">
                      {item.brand}
                    </span>
                    {item.investor !== ownerName && (
                      <Badge color="purple" className="text-[9px] px-1 py-0">
                        {item.investor}
                      </Badge>
                    )}
                  </div>
                  <h3 className={`text-sm font-bold truncate ${isSold ? 'text-gray-500' : 'text-gray-900'}`} title={item.name}>
                    {item.name}
                  </h3>
                </div>
              </div>

              {/* Cost & cash info */}
              <div className="flex flex-wrap gap-1.5 mb-2 text-[10px]">
                <span className="text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
                  Costo: {formatCurrency(totalCost)}
                </span>
                {item.paid_from_cash > 0 && (
                  <span className="text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">
                    Desde caja: {formatCurrency(item.paid_from_cash)}
                  </span>
                )}
                {item.client_prepayment > 0 && (
                  <span className="text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">
                    Prepago: {formatCurrency(item.client_prepayment)}
                  </span>
                )}
              </div>

              {/* Level bar for stock items */}
              {!isSold && !isTransit && (
                <div className="mb-3">
                  <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                    <span>Nivel</span>
                    <span>
                      {item.remaining}/{item.capacity}ml
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.remaining < item.capacity * 0.2 ? 'bg-red-500' : 'bg-gray-800'}`}
                      style={{ width: `${(item.remaining / item.capacity) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-auto pt-2 border-t border-gray-50 flex space-x-1 justify-end">
                <button
                  onClick={() => onEditItem(item)}
                  className="p-1.5 text-gray-400 hover:text-black hover:bg-gray-100 rounded"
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
                {!isSold && !isTransit && (
                  <>
                    <button
                      onClick={() => onAdjustStock(item)}
                      className="p-1.5 text-gray-400 hover:text-black"
                    >
                      <Scale size={14} />
                    </button>
                    <button
                      onClick={() => onSellItem(item)}
                      className="px-3 py-1 bg-black text-white text-xs rounded"
                    >
                      Vender
                    </button>
                  </>
                )}
              </div>
            </Card>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-sm text-gray-400">
            No hay productos con este filtro.
          </div>
        )}
      </div>
    </div>
  )
}
