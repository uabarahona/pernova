import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Pencil, DollarSign, Scale } from 'lucide-react'
import { useInventory } from './inventory-queries'
import { useAuth } from '@/features/auth/use-auth'
import type { InventoryItem } from '@/lib/supabase'

interface InventoryPageProps {
  onEditItem: (item: InventoryItem) => void
  onViewCosts: (item: InventoryItem) => void
  onAdjustStock: (item: InventoryItem) => void
  onSellItem: (item: InventoryItem) => void
}

export default function InventoryPage({
  onEditItem,
  onViewCosts,
  onAdjustStock,
  onSellItem,
}: InventoryPageProps) {
  const { data: inventory = [], isLoading } = useInventory()
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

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

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {inventory.map((item) => (
        <Card
          key={item.id}
          className="p-3 relative group hover:shadow-md transition-shadow flex flex-col h-full"
        >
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
              <h3 className="text-sm font-bold text-gray-900 truncate" title={item.name}>
                {item.name}
              </h3>
            </div>
            <div
              className={`w-2 h-2 rounded-full flex-shrink-0 ml-2 ${
                item.status === 'sold'
                  ? 'bg-emerald-500'
                  : item.status === 'transit'
                    ? 'bg-orange-500'
                    : 'bg-blue-500'
              }`}
            />
          </div>

          {item.status !== 'sold' && item.status !== 'transit' && (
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
            {item.status !== 'sold' && item.status !== 'transit' && (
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
      ))}
    </div>
  )
}
