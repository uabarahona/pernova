import { useState, useEffect } from 'react'
import { Truck, Wallet, Landmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCreateExpense, useCreatePayment, useCreateCapitalContribution } from './finances-queries'
import { useAuth } from '@/features/auth/use-auth'
import { useStats } from '@/features/dashboard/use-stats'
import { todayISO } from '@/lib/utils'
import type { InvestorAccount } from '@/lib/calculations'

// --- Expense Modal ---

interface ExpenseModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ExpenseModal({ open, onOpenChange }: ExpenseModalProps) {
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<'operational' | 'personal'>('operational')

  const createExpense = useCreateExpense()

  useEffect(() => {
    if (open) {
      setDesc('')
      setAmount('')
      setCategory('operational')
    }
  }, [open])

  const handleSave = async () => {
    if (!desc || !amount) return
    await createExpense.mutateAsync({
      description: desc,
      amount: Number(amount),
      category,
      date: todayISO(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo Gasto General</DialogTitle>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <div>
            <Label>Descripción</Label>
            <Input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ej. Packaging cajas negras"
            />
          </div>
          <div>
            <Label>Monto (Bs)</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div
              onClick={() => setCategory('operational')}
              className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center transition-all ${
                category === 'operational'
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Truck
                className={
                  category === 'operational' ? 'text-orange-600' : 'text-gray-400'
                }
                size={20}
              />
              <span
                className={`text-[10px] font-bold mt-1 ${
                  category === 'operational' ? 'text-orange-700' : 'text-gray-500'
                }`}
              >
                OPERATIVO
              </span>
            </div>
            <div
              onClick={() => setCategory('personal')}
              className={`cursor-pointer border rounded-lg p-3 flex flex-col items-center justify-center transition-all ${
                category === 'personal'
                  ? 'border-purple-500 bg-purple-50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Wallet
                className={
                  category === 'personal' ? 'text-purple-600' : 'text-gray-400'
                }
                size={20}
              />
              <span
                className={`text-[10px] font-bold mt-1 ${
                  category === 'personal' ? 'text-purple-700' : 'text-gray-500'
                }`}
              >
                PERSONAL
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={createExpense.isPending}>
            {createExpense.isPending ? 'Guardando...' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// --- Payment Modal ---

interface PaymentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  investor: InvestorAccount | null
}

export function PaymentModal({ open, onOpenChange, investor }: PaymentModalProps) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const createPayment = useCreatePayment()

  useEffect(() => {
    if (open) {
      setAmount('')
      setNote('')
    }
  }, [open])

  if (!investor) return null

  const handleConfirm = async () => {
    if (!amount) return
    await createPayment.mutateAsync({
      investor: investor.name,
      amount: Number(amount),
      date: todayISO(),
      note: note || null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader className="bg-purple-50">
          <DialogTitle className="text-purple-900">
            Registrar Pago a {investor.name}
          </DialogTitle>
          <p className="text-xs text-purple-600 mt-1">
            Deuda Total Actual: Bs {Math.round(investor.totalOwed)}
          </p>
        </DialogHeader>
        <div className="p-5 space-y-4">
          <div>
            <Label>Monto a Pagar (Bs)</Label>
            <Input
              type="number"
              autoFocus
              className="border-2 border-purple-200 text-lg font-bold text-purple-900"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>Nota</Label>
            <Input
              placeholder="Ej. Pago parcial..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleConfirm} disabled={createPayment.isPending}>
            {createPayment.isPending ? 'Registrando...' : 'Confirmar Pago'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// --- Capital Contribution Modal ---

interface CapitalModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CapitalModal({ open, onOpenChange }: CapitalModalProps) {
  const { user } = useAuth()
  const ownerName = user?.email?.split('@')[0] ?? 'Yo'
  const { stats } = useStats()

  const [investorType, setInvestorType] = useState<'self' | 'other'>('self')
  const [investorName, setInvestorName] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const createContribution = useCreateCapitalContribution()

  // Collect known investor names from existing capital balances and investor accounts
  const knownInvestors = Array.from(
    new Set([
      ...stats.investorsList.map((i) => i.name),
      ...stats.capitalBalances.map((c) => c.name),
    ])
  ).filter((name) => name !== ownerName)

  useEffect(() => {
    if (open) {
      setInvestorType('self')
      setInvestorName('')
      setAmount('')
      setNote('')
    }
  }, [open])

  const handleSave = async () => {
    if (!amount) return
    const investor = investorType === 'self' ? ownerName : investorName
    if (!investor) return

    await createContribution.mutateAsync({
      investor,
      amount: Number(amount),
      date: todayISO(),
      note: note || null,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Landmark size={18} className="mr-2" /> Agregar Capital
          </DialogTitle>
          <p className="text-xs text-gray-500 mt-1">
            Registrar dinero entrante para invertir
          </p>
        </DialogHeader>
        <div className="p-5 space-y-4">
          {/* Who is contributing */}
          <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
            <label className="text-xs font-bold text-emerald-800 mb-2 block">
              ¿Quién aporta el capital?
            </label>
            <div className="flex space-x-2 text-xs mb-2">
              <button
                onClick={() => setInvestorType('self')}
                className={`flex-1 py-1.5 rounded border ${
                  investorType === 'self'
                    ? 'bg-white border-emerald-500 text-emerald-700 shadow-sm font-bold'
                    : 'border-transparent text-gray-500 hover:bg-emerald-100'
                }`}
              >
                Yo ({ownerName})
              </button>
              <button
                onClick={() => setInvestorType('other')}
                className={`flex-1 py-1.5 rounded border ${
                  investorType === 'other'
                    ? 'bg-white border-emerald-500 text-emerald-700 shadow-sm font-bold'
                    : 'border-transparent text-gray-500 hover:bg-emerald-100'
                }`}
              >
                Otro Inversor
              </button>
            </div>
            {investorType === 'other' && (
              <div>
                {knownInvestors.length > 0 && (
                  <select
                    className="w-full text-xs border border-emerald-200 rounded p-1.5 mb-2 bg-white"
                    value={investorName}
                    onChange={(e) => setInvestorName(e.target.value)}
                  >
                    <option value="">Seleccionar inversor...</option>
                    {knownInvestors.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                    <option value="__new">+ Nuevo inversor</option>
                  </select>
                )}
                {(knownInvestors.length === 0 || investorName === '__new') && (
                  <Input
                    className="border-emerald-200 text-xs"
                    placeholder="Nombre del inversor"
                    value={investorName === '__new' ? '' : investorName}
                    onChange={(e) => setInvestorName(e.target.value)}
                  />
                )}
              </div>
            )}
          </div>

          <div>
            <Label>Monto (Bs)</Label>
            <Input
              type="number"
              autoFocus
              className="border-2 border-emerald-200 text-lg font-bold"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div>
            <Label>Nota (Opcional)</Label>
            <Input
              placeholder="Ej. Capital inicial, reinversión..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={createContribution.isPending}>
            {createContribution.isPending ? 'Guardando...' : 'Registrar Capital'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
