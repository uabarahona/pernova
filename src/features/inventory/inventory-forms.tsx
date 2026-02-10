import { useState, useEffect } from 'react'
import { Coins, Plus, Trash2, Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCreateItem, useUpdateItem, useAddExtraCost, useDeleteExtraCost, useAdjustStock } from './inventory-queries'
import { useCreateExpense } from '@/features/finances/finances-queries'
import { useStats } from '@/features/dashboard/use-stats'
import { useAuth } from '@/features/auth/use-auth'
import type { InventoryItem } from '@/lib/supabase'
import { todayISO } from '@/lib/utils'

// --- Add/Edit Item Modal ---

interface AddEditItemModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem: InventoryItem | null
}

interface ItemFormState {
  name: string
  brand: string
  baseCost: string
  capacity: string
  remaining: string
  tracking: string
  isUsed: boolean
  investor: string
  splitOwner: string
  splitInvestor: string
  fundingSource: 'pocket' | 'cash' | 'mixed'
  paidFromCash: string
  hasClient: boolean
  clientName: string
  clientPrepayment: string
  sellPriceKnown: boolean
  expectedSellPrice: string
  depositFundedPurchase: boolean
}

function getInitialState(editItem: InventoryItem | null): ItemFormState {
  if (editItem) {
    return {
      name: editItem.name,
      brand: editItem.brand,
      baseCost: String(editItem.base_cost),
      capacity: String(editItem.capacity),
      remaining: String(editItem.remaining),
      tracking: editItem.tracking || '',
      isUsed: false,
      investor: editItem.investor,
      splitOwner: String(editItem.profit_split_owner),
      splitInvestor: String(editItem.profit_split_investor),
      fundingSource:
        editItem.paid_from_cash >= editItem.base_cost && editItem.paid_from_cash > 0
          ? 'cash'
          : editItem.paid_from_cash > 0
            ? 'mixed'
            : 'pocket',
      paidFromCash: String(editItem.paid_from_cash || 0),
      hasClient: (editItem.client_prepayment || 0) > 0,
      clientName: editItem.client_name || '',
      clientPrepayment: String(editItem.client_prepayment || 0),
      sellPriceKnown: (editItem.expected_sell_price || 0) > 0,
      expectedSellPrice: String(editItem.expected_sell_price || 0),
      depositFundedPurchase: editItem.deposit_funded_purchase ?? true,
    }
  }
  return {
    name: '',
    brand: '',
    baseCost: '',
    capacity: '100',
    remaining: '100',
    tracking: '',
    isUsed: false,
    investor: 'Yo',
    splitOwner: '70',
    splitInvestor: '30',
    fundingSource: 'pocket',
    paidFromCash: '0',
    hasClient: false,
    clientName: '',
    clientPrepayment: '0',
    sellPriceKnown: false,
    expectedSellPrice: '0',
    depositFundedPurchase: true,
  }
}

export function AddEditItemModal({ open, onOpenChange, editItem }: AddEditItemModalProps) {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

  const [form, setForm] = useState<ItemFormState>(getInitialState(editItem))
  const [showNewInvestor, setShowNewInvestor] = useState(false)
  const createItem = useCreateItem()
  const updateItem = useUpdateItem()
  const { stats, inventory } = useStats()

  const isEditing = !!editItem

  // Build unique list of known investors from inventory
  const knownInvestors: string[] = Array.from(
    new Set(inventory.map((i) => i.investor).filter(Boolean))
  ).sort((a, b) => (a === ownerName ? -1 : b === ownerName ? 1 : a.localeCompare(b)))

  // Get investor's available capital
  const investorCapital = stats.capitalBalances.find(
    (c) => c.name === form.investor
  )?.available ?? 0

  // Compute available cash based on selected investor
  const availableCash = form.investor === ownerName
    ? stats.ownerCash
    : (stats.investorsCashList.find((i) => i.name === form.investor)?.totalOwed ?? 0)

  // Calculate the gap: cost minus prepayment (if client)
  const baseCost = Number(form.baseCost) || 0
  const prepay = form.hasClient ? (Number(form.clientPrepayment) || 0) : 0
  const gap = Math.max(0, baseCost - prepay)

  useEffect(() => {
    if (open) {
      const initial = getInitialState(editItem)
      // Set default investor to current user if creating
      if (!editItem) {
        initial.investor = ownerName
      }
      setForm(initial)
      setShowNewInvestor(false)
    }
  }, [open, editItem, ownerName])

  const handleSave = async () => {
    // paid_from_cash = only existing business cash used to buy the item.
    // Client prepayment is a separate source — it covers part of the cost directly.
    // If prepay >= cost, no cash is needed from any source.
    const costGap = Math.max(0, Number(form.baseCost) - (form.hasClient ? Number(form.clientPrepayment) || 0 : 0))
    const paidFromCash =
      costGap === 0
        ? 0
        : form.fundingSource === 'cash'
          ? costGap
          : form.fundingSource === 'mixed'
            ? Number(form.paidFromCash)
            : 0

    const splitOwner = form.investor === ownerName ? 100 : Number(form.splitOwner)
    const splitInvestor = form.investor === ownerName ? 0 : Number(form.splitInvestor)

    if (isEditing && editItem) {
      await updateItem.mutateAsync({
        id: editItem.id,
        name: form.name,
        brand: form.brand,
        base_cost: Number(form.baseCost),
        capacity: Number(form.capacity),
        remaining: Number(form.remaining),
        tracking: form.tracking,
        investor: form.investor,
        profit_split_owner: splitOwner,
        profit_split_investor: splitInvestor,
        paid_from_cash: paidFromCash,
        client_prepayment: form.hasClient ? Number(form.clientPrepayment) : 0,
        client_name: form.hasClient ? form.clientName || null : null,
        expected_sell_price: form.sellPriceKnown ? Number(form.expectedSellPrice) : 0,
        deposit_funded_purchase: form.hasClient ? form.depositFundedPurchase : true,
      })
    } else {
      await createItem.mutateAsync({
        name: form.name,
        brand: form.brand,
        base_cost: Number(form.baseCost),
        capacity: Number(form.capacity),
        remaining: form.isUsed ? Number(form.remaining) : Number(form.capacity),
        tracking: form.tracking,
        investor: form.investor,
        profit_split_owner: splitOwner,
        profit_split_investor: splitInvestor,
        paid_from_cash: paidFromCash,
        client_prepayment: form.hasClient ? Number(form.clientPrepayment) : 0,
        client_name: form.hasClient ? form.clientName || null : null,
        expected_sell_price: form.sellPriceKnown ? Number(form.expectedSellPrice) : 0,
        deposit_funded_purchase: form.hasClient ? form.depositFundedPurchase : true,
      })
    }
    onOpenChange(false)
  }

  const isPending = createItem.isPending || updateItem.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Inversión' : 'Nueva Inversión'}</DialogTitle>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Perfume</Label>
              <Input
                placeholder="Ej. Haltane"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Marca</Label>
              <Input
                placeholder="Ej. PdM"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
            <div>
              <Label>Costo Base (Bs)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={form.baseCost}
                onChange={(e) => setForm({ ...form, baseCost: e.target.value })}
              />
            </div>
          </div>

          {/* Funding Source */}
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-blue-800 flex items-center">
                <Coins size={12} className="mr-1" /> {gap > 0 ? `¿De dónde salen los Bs ${Math.round(gap)}?` : '¿Origen del Dinero?'}
              </span>
              <span className="text-[10px] text-blue-600">
                Disp: Bs {Math.round(availableCash)}
              </span>
            </div>
            {prepay > 0 && prepay < baseCost && (
              <p className="text-[10px] text-blue-700 mb-2">
                El cliente prepagó Bs {prepay} de Bs {baseCost}. Faltan <span className="font-bold">Bs {gap}</span>.
              </p>
            )}
            {prepay >= baseCost && baseCost > 0 ? (
              <p className="text-[10px] text-emerald-700 font-medium">
                ✓ El prepago del cliente cubre el costo completo
              </p>
            ) : (
              <>
                <div className="flex space-x-2 text-xs mb-2">
                  {(['pocket', 'cash', 'mixed'] as const).map((src) => (
                    <button
                      key={src}
                      onClick={() => setForm({ ...form, fundingSource: src, paidFromCash: src === 'cash' ? String(gap) : '0' })}
                      className={`flex-1 py-1.5 rounded border ${
                        form.fundingSource === src
                          ? 'bg-white border-blue-500 text-blue-700 shadow-sm font-bold'
                          : 'border-transparent text-gray-500 hover:bg-blue-100'
                      }`}
                    >
                      {src === 'pocket'
                        ? 'Bolsillo (Nuevo)'
                        : src === 'cash'
                          ? 'Caja (Reinv.)'
                          : 'Mixto'}
                    </button>
                  ))}
                </div>
                {form.fundingSource === 'cash' && gap > availableCash && availableCash >= 0 && (
                  <p className="text-[10px] text-orange-600">
                    ⚠ Solo hay Bs {Math.round(availableCash)} disponibles en caja. Faltan Bs {Math.round(gap - availableCash)}.
                  </p>
                )}
                {form.fundingSource === 'mixed' && (
                  <div>
                    <label className="block text-[10px] font-bold text-blue-800 mb-1">
                      Monto sacado de Caja (máx Bs {Math.round(availableCash)})
                    </label>
                    <Input
                      type="number"
                      className="border-blue-200 text-xs"
                      placeholder="Cuánto pusiste de la caja?"
                      value={form.paidFromCash}
                      onChange={(e) => setForm({ ...form, paidFromCash: e.target.value })}
                    />
                    {Number(form.paidFromCash) > 0 && gap > 0 && (
                      <p className="text-[10px] text-blue-600 mt-1">
                        Caja: Bs {form.paidFromCash} + Bolsillo: Bs {Math.max(0, gap - Number(form.paidFromCash))}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Investor */}
          <div className="bg-purple-50 p-3 rounded-lg border border-purple-100">
            <label className="text-xs font-bold text-purple-800 mb-2 block">
              Inversionista (Dueño del Item)
            </label>
            <select
              className="w-full text-sm border border-purple-200 rounded p-2 bg-white mb-2"
              value={showNewInvestor ? '__new__' : form.investor}
              onChange={(e) => {
                const val = e.target.value
                if (val === '__new__') {
                  setShowNewInvestor(true)
                  setForm({
                    ...form,
                    investor: '',
                    splitOwner: '70',
                    splitInvestor: '30',
                  })
                } else {
                  setShowNewInvestor(false)
                  setForm({
                    ...form,
                    investor: val,
                    splitOwner: val === ownerName ? '100' : '70',
                    splitInvestor: val === ownerName ? '0' : '30',
                  })
                }
              }}
            >
              {knownInvestors.map((name) => (
                <option key={name} value={name}>
                  {name === ownerName ? `Yo (${ownerName})` : name}
                </option>
              ))}
              {!knownInvestors.includes(ownerName) && (
                <option value={ownerName}>Yo ({ownerName})</option>
              )}
              <option value="__new__">+ Nuevo Inversor</option>
            </select>
            {(showNewInvestor || (form.investor !== ownerName && !knownInvestors.includes(form.investor) && form.investor !== '')) && (
              <div className="space-y-2">
                <Input
                  className="border-purple-200"
                  placeholder="Nombre del nuevo inversionista"
                  value={form.investor}
                  autoFocus
                  onChange={(e) => setForm({ ...form, investor: e.target.value })}
                />
              </div>
            )}
            {form.investor !== ownerName && form.investor !== '' && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center space-x-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-purple-600">Mi Comisión %</label>
                    <Input
                      type="number"
                      className="border-purple-200 text-xs"
                      value={form.splitOwner}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          splitOwner: e.target.value,
                          splitInvestor: String(100 - Number(e.target.value)),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            )}
            {/* Show investor's available capital if they have some */}
            {investorCapital > 0 && (
              <div className="mt-2 p-2 bg-purple-100 rounded text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-purple-700 font-medium">
                    Capital disponible de {form.investor === ownerName ? 'Yo' : form.investor}:
                  </span>
                  <span className="font-bold text-purple-900">Bs {Math.round(investorCapital)}</span>
                </div>
                {baseCost > investorCapital && baseCost > 0 && (
                  <p className="text-[10px] text-orange-600 mt-1">
                    ⚠ El costo excede el capital disponible por Bs {Math.round(baseCost - investorCapital)}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Client Pre-payment */}
          <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-amber-800">
                ¿Ya tienes un cliente?
              </label>
              <button
                onClick={() => setForm({ ...form, hasClient: !form.hasClient, clientName: '', clientPrepayment: '0', sellPriceKnown: false, expectedSellPrice: '0', depositFundedPurchase: true })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  form.hasClient ? 'bg-amber-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    form.hasClient ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            {form.hasClient && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[10px] font-bold text-amber-800 mb-1">
                    Nombre del Cliente
                  </label>
                  <Input
                    className="border-amber-200 text-xs"
                    placeholder="Nombre del cliente"
                    value={form.clientName}
                    onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-amber-800 mb-1">
                    Monto Prepagado (Bs)
                  </label>
                  <Input
                    type="number"
                    className="border-amber-200 text-xs"
                    placeholder="Ej. 2500"
                    value={form.clientPrepayment}
                    onChange={(e) => setForm({ ...form, clientPrepayment: e.target.value })}
                  />
                </div>
                {Number(form.clientPrepayment) > 0 && (
                  <div className="flex items-center justify-between mt-1">
                    <label className="text-[10px] font-bold text-amber-800">
                      ¿Este dinero ayudó a comprar el perfume?
                    </label>
                    <button
                      onClick={() => setForm({ ...form, depositFundedPurchase: !form.depositFundedPurchase })}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        form.depositFundedPurchase ? 'bg-amber-500' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          form.depositFundedPurchase ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                )}
                {Number(form.clientPrepayment) > 0 && !form.depositFundedPurchase && (
                  <p className="text-[10px] text-amber-600 italic">
                    El perfume ya estaba comprado — el depósito es una reserva (cash en caja)
                  </p>
                )}
                <div className="flex items-center justify-between mt-1">
                  <label className="text-[10px] font-bold text-amber-800">
                    ¿Precio de venta definido?
                  </label>
                  <button
                    onClick={() => setForm({ ...form, sellPriceKnown: !form.sellPriceKnown, expectedSellPrice: '0' })}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      form.sellPriceKnown ? 'bg-amber-500' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        form.sellPriceKnown ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                {form.sellPriceKnown && (
                  <div>
                    <label className="block text-[10px] font-bold text-amber-800 mb-1">
                      Precio de Venta Esperado (Bs)
                    </label>
                    <Input
                      type="number"
                      className="border-amber-200 text-xs"
                      placeholder="Ej. 3000"
                      value={form.expectedSellPrice}
                      onChange={(e) => setForm({ ...form, expectedSellPrice: e.target.value })}
                    />
                    {Number(form.expectedSellPrice) > 0 && Number(form.clientPrepayment) > 0 && (
                      <p className="text-[10px] text-amber-700 mt-1">
                        Restante por cobrar: <span className="font-bold">Bs {Number(form.expectedSellPrice) - Number(form.clientPrepayment)}</span>
                      </p>
                    )}
                  </div>
                )}
                {!form.sellPriceKnown && Number(form.clientPrepayment) > 0 && (
                  <p className="text-[10px] text-amber-600 italic">
                    Se definirá el precio al recibir el producto
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Capacity */}
          <div className="pt-2 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Capacidad (ml)</Label>
                <Input
                  type="number"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                />
              </div>
              {!isEditing && form.isUsed && (
                <div>
                  <Label className="text-emerald-600">Líquido Actual</Label>
                  <Input
                    type="number"
                    className="border-emerald-200 bg-emerald-50 font-bold text-emerald-800"
                    value={form.remaining}
                    onChange={(e) => setForm({ ...form, remaining: e.target.value })}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Tracking */}
          <div>
            <Label>Link UPS / Tracking (Opcional)</Label>
            <Input
              placeholder="https://..."
              value={form.tracking}
              onChange={(e) => setForm({ ...form, tracking: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isPending}>
            {isPending ? 'Guardando...' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// --- Product Costs Modal ---

interface ProductCostsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: InventoryItem | null
}

export function ProductCostsModal({ open, onOpenChange, item }: ProductCostsModalProps) {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'

  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState(ownerName)

  const addCost = useAddExtraCost()
  const deleteCost = useDeleteExtraCost()

  if (!item) return null

  const handleAdd = async () => {
    if (!desc || !amount) return
    await addCost.mutateAsync({
      item_id: item.id,
      description: desc,
      amount: Number(amount),
      paid_by: paidBy,
    })
    setDesc('')
    setAmount('')
    setPaidBy(ownerName)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader className="flex flex-row justify-between items-center">
          <div>
            <DialogTitle>Costos Específicos</DialogTitle>
            <p className="text-xs text-gray-500">{item.name}</p>
          </div>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <div className="bg-gray-50 p-3 rounded-lg space-y-2 border border-gray-100">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Costo Base Compra:</span>
              <span className="font-medium">Bs {item.base_cost}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Inversionista:</span>
              <span className="font-medium text-purple-700">{item.investor}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-900 mb-2 uppercase">
              Costos Adicionales
            </h4>
            <div className="space-y-2 mb-3">
              {item.extra_costs && item.extra_costs.length > 0 ? (
                item.extra_costs.map((cost) => (
                  <div
                    key={cost.id}
                    className="flex justify-between items-center text-sm p-2 bg-white border border-gray-100 rounded shadow-sm"
                  >
                    <div>
                      <span className="text-gray-700 block">{cost.description}</span>
                      <span className="text-[10px] text-gray-400">
                        Pagado por: {cost.paid_by || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-bold mr-3 text-red-600">- Bs {cost.amount}</span>
                      <button
                        onClick={() => deleteCost.mutate(cost.id)}
                        className="text-gray-300 hover:text-red-500"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 italic text-center py-2">
                  No hay costos extras. ¡Agrega aduana o envío aquí!
                </p>
              )}
            </div>

            <div className="flex flex-col space-y-2 mt-2 bg-gray-50 p-2 rounded border border-gray-200">
              <div className="flex space-x-2">
                <Input
                  placeholder="Descripción"
                  className="flex-1 text-xs"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
                <Input
                  type="number"
                  placeholder="Monto"
                  className="w-20 text-xs"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-xs text-gray-500">¿Quién pagó?</label>
                <select
                  className="text-xs border border-gray-200 rounded p-1 bg-white"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                >
                  <option value={ownerName}>{ownerName} (Yo)</option>
                  {item.investor !== ownerName && (
                    <option value={item.investor}>{item.investor}</option>
                  )}
                </select>
                <Button
                  size="sm"
                  onClick={handleAdd}
                  disabled={addCost.isPending}
                  className="ml-2"
                >
                  <Plus size={14} />
                  Agregar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// --- Adjust Stock Modal ---

interface AdjustStockModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: InventoryItem | null
}

export function AdjustStockModal({ open, onOpenChange, item }: AdjustStockModalProps) {
  const [actualRemaining, setActualRemaining] = useState('')
  const [reason, setReason] = useState<'personal' | 'loss' | 'adjustment'>('personal')

  const adjustStock = useAdjustStock()
  const createExpense = useCreateExpense()

  useEffect(() => {
    if (open && item) {
      setActualRemaining(String(item.remaining))
      setReason('personal')
    }
  }, [open, item])

  if (!item) return null

  const handleConfirm = async () => {
    const actual = Number(actualRemaining)
    const diff = item.remaining - actual

    await adjustStock.mutateAsync({ itemId: item.id, remaining: actual })

    if (diff > 0 && reason !== 'adjustment') {
      const totalCost =
        item.base_cost + (item.extra_costs?.reduce((a, b) => a + b.amount, 0) || 0)
      const costPerMl = totalCost / item.capacity
      const lossValue = diff * costPerMl

      const expenseType = reason === 'personal' ? 'personal' : 'operational'
      const expenseDesc =
        reason === 'personal'
          ? `Uso Personal: ${item.name} (${diff}ml)`
          : `Merma/Desperdicio: ${item.name} (${diff}ml)`

      await createExpense.mutateAsync({
        description: expenseDesc,
        amount: Math.round(lossValue),
        category: expenseType,
        date: todayISO(),
      })
    }

    onOpenChange(false)
  }

  const isPending = adjustStock.isPending || createExpense.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="flex flex-row items-center space-x-3">
          <Scale size={18} />
          <div>
            <DialogTitle>Ajustar Stock</DialogTitle>
            <p className="text-xs text-gray-500">{item.name}</p>
          </div>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <div>
            <Label className="text-gray-900">Realidad (ml)</Label>
            <Input
              type="number"
              className="border-2 border-black text-xl font-bold text-center p-3"
              value={actualRemaining}
              onChange={(e) => setActualRemaining(e.target.value)}
            />
          </div>
          {actualRemaining && Number(actualRemaining) < item.remaining && (
            <div>
              <Label>Motivo Diferencia</Label>
              <select
                className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white"
                value={reason}
                onChange={(e) =>
                  setReason(e.target.value as 'personal' | 'loss' | 'adjustment')
                }
              >
                <option value="personal">Uso Personal</option>
                <option value="loss">Desperdicio</option>
                <option value="adjustment">Error Cálculo</option>
              </select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleConfirm} disabled={isPending}>
            {isPending ? 'Guardando...' : 'Confirmar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
