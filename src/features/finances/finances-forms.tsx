import { useState, useEffect } from 'react'
import { Truck, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useCreateExpense, useCreatePayment } from './finances-queries'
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
