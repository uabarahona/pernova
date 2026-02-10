import { useState, useMemo, useEffect } from 'react'
import { Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCreateSale } from './sales-queries'
import { getItemTotalCost, getCostForSale } from '@/lib/calculations'
import { todayISO } from '@/lib/utils'
import { useAuth } from '@/features/auth/use-auth'
import type { InventoryItem } from '@/lib/supabase'

interface SaleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: InventoryItem | null
}

export default function SaleModal({ open, onOpenChange, item }: SaleModalProps) {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

  const [price, setPrice] = useState('')
  const [type, setType] = useState<'whole' | 'decant'>('whole')
  const [decantSize, setDecantSize] = useState(5)
  const [ownerAmount, setOwnerAmount] = useState(0)

  const createSale = useCreateSale()

  useEffect(() => {
    if (open && item) {
      setPrice(item.expected_sell_price > 0 ? String(item.expected_sell_price) : '')
      setType('whole')
      setDecantSize(5)
      setOwnerAmount(0)
    }
  }, [open, item])

  const calc = useMemo(() => {
    if (!item) return { costForSale: 0, grossProfit: 0, minPrice: 0, marginPercent: 0, ownerPercent: 100, investorPercent: 0, investorAmount: 0 }

    const totalItemCost = getItemTotalCost(item)
    const costForSale = getCostForSale(totalItemCost, item.capacity, type, decantSize)
    const priceVal = Number(price) || 0
    const grossProfit = Math.max(0, priceVal - costForSale)
    const marginPercent = priceVal > 0 ? (grossProfit / priceVal) * 100 : 0

    const ownerPct = item.profit_split_owner / 100
    const defaultOwnerAmount = Number((grossProfit * ownerPct).toFixed(2))
    const defaultInvestorAmount = Number((grossProfit * (1 - ownerPct)).toFixed(2))

    return {
      costForSale,
      grossProfit,
      minPrice: costForSale,
      marginPercent,
      ownerPercent: item.profit_split_owner,
      investorPercent: item.profit_split_investor,
      defaultOwnerAmount,
      defaultInvestorAmount,
      investorAmount: grossProfit - ownerAmount,
    }
  }, [item, price, type, decantSize, ownerAmount])

  // Reset owner amount when gross profit changes
  useEffect(() => {
    if (item) {
      const ownerPct = item.profit_split_owner / 100
      setOwnerAmount(Number((calc.grossProfit * ownerPct).toFixed(2)))
    }
  }, [calc.grossProfit, item])

  if (!item) return null

  const handleOwnerAmountChange = (val: string) => {
    const amount = Number(val)
    setOwnerAmount(amount)
  }

  const handleOwnerPercentChange = (val: string) => {
    const pct = Number(val)
    setOwnerAmount(Number((calc.grossProfit * (pct / 100)).toFixed(2)))
  }

  const handleConfirm = async () => {
    if (!price) return

    const investorAmount = Math.max(0, calc.grossProfit - ownerAmount)

    await createSale.mutateAsync({
      item_id: item.id,
      item_name: item.name,
      date: todayISO(),
      type,
      decant_size: type === 'decant' ? decantSize : null,
      price: Number(price),
      cost: calc.costForSale,
      profit: calc.grossProfit,
      investor: item.investor,
      split_owner_bs: ownerAmount,
      split_investor_bs: investorAmount,
    })

    onOpenChange(false)
  }

  const currentOwnerPercent = calc.grossProfit > 0 ? (ownerAmount / calc.grossProfit) * 100 : 0
  const investorAmount = Math.max(0, calc.grossProfit - ownerAmount)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar Venta</DialogTitle>
          <p className="text-xs text-gray-500">{item.name}</p>
        </DialogHeader>
        <div className="p-5 space-y-6">
          {/* Client Pre-payment Info */}
          {item.client_prepayment > 0 && (
            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-amber-800">Prepago de Cliente</span>
                {item.client_name && (
                  <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                    {item.client_name}
                  </span>
                )}
              </div>
              <div className="flex justify-between text-xs text-amber-700">
                <span>Ya pagado:</span>
                <span className="font-bold">Bs {item.client_prepayment}</span>
              </div>
              {Number(price) > 0 && (
                <div className="flex justify-between text-xs mt-1 pt-1 border-t border-amber-200">
                  <span className="text-amber-800 font-medium">Restante por cobrar:</span>
                  <span className={`font-bold ${Number(price) - item.client_prepayment > 0 ? 'text-amber-900' : 'text-emerald-600'}`}>
                    Bs {Math.max(0, Number(price) - item.client_prepayment)}
                  </span>
                </div>
              )}
              {!Number(price) && item.expected_sell_price === 0 && (
                <p className="text-[10px] text-amber-600 italic mt-1">
                  Define el precio de venta para ver cuánto falta por cobrar
                </p>
              )}
            </div>
          )}

          {/* Type Toggle */}
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setType('whole')}
              className={`flex-1 py-1.5 text-xs font-bold rounded transition-all ${
                type === 'whole' ? 'bg-white shadow-sm text-black' : 'text-gray-500'
              }`}
            >
              Botella
            </button>
            <button
              onClick={() => setType('decant')}
              className={`flex-1 py-1.5 text-xs font-bold rounded transition-all ${
                type === 'decant' ? 'bg-white shadow-sm text-black' : 'text-gray-500'
              }`}
            >
              Decant
            </button>
          </div>

          {/* Decant Size */}
          {type === 'decant' && (
            <div>
              <Label>Tamaño</Label>
              <div className="grid grid-cols-3 gap-2">
                {[2, 5, 10].map((size) => (
                  <button
                    key={size}
                    onClick={() => setDecantSize(size)}
                    className={`py-2 border rounded-lg text-sm font-bold transition-colors ${
                      decantSize === size
                        ? 'border-black bg-black text-white'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {size}ml
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Price */}
          <div>
            <div className="flex justify-between mb-1">
              <Label className="mb-0">Precio de Venta (Bs)</Label>
              <span className="text-xs text-red-500 font-medium">
                Mínimo (Costo): Bs {Math.round(calc.minPrice)}
              </span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">
                Bs
              </span>
              <Input
                type="number"
                className="pl-8 text-lg font-bold"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>

            {Number(price) > 0 && (
              <div
                className={`mt-2 p-2 rounded-lg flex justify-between items-center ${
                  calc.marginPercent > 0
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-50 text-red-800'
                }`}
              >
                <span className="text-xs font-bold">Margen / Conversión:</span>
                <span className="text-sm font-black">{calc.marginPercent.toFixed(1)}%</span>
              </div>
            )}
          </div>

          {/* Profit Split (only for non-owner investors) */}
          {item.investor !== ownerName && Number(price) > 0 && (
            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-purple-800 flex items-center">
                  <Users size={12} className="mr-1" /> Distribución de Ganancia
                </span>
                <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-0.5 rounded">
                  Total Ganancia: Bs {calc.grossProfit.toFixed(2)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-purple-700 font-bold mb-1 block">
                    Tu Parte ({ownerName})
                  </label>
                  <div className="relative mb-2">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                      Bs
                    </span>
                    <Input
                      type="number"
                      className="pl-6 border-purple-200 text-sm font-bold text-gray-900 focus:border-purple-500"
                      value={ownerAmount}
                      onChange={(e) => handleOwnerAmountChange(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Input
                      type="number"
                      className="pr-6 border-purple-200 text-xs"
                      value={Number(currentOwnerPercent.toFixed(1))}
                      onChange={(e) => handleOwnerPercentChange(e.target.value)}
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                      %
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-purple-700 font-bold mb-1 block">
                    Inversor ({item.investor})
                  </label>
                  <div className="relative mb-2">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                      Bs
                    </span>
                    <Input
                      type="number"
                      disabled
                      className="pl-6 border-gray-200 bg-gray-50 text-sm font-medium text-gray-600"
                      value={investorAmount.toFixed(2)}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleConfirm} disabled={createSale.isPending || !price}>
            {createSale.isPending ? 'Registrando...' : 'Confirmar Venta'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
