import { Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useExpenses, useInvestorPayments } from './finances-queries'
import { useStats } from '@/features/dashboard/use-stats'
import { formatDate } from '@/lib/utils'

interface FinancesPageProps {
  onAddExpense: () => void
}

export default function FinancesPage({ onAddExpense }: FinancesPageProps) {
  const { data: expenses = [], isLoading: expLoading } = useExpenses()
  const { data: payments = [], isLoading: payLoading } = useInvestorPayments()
  const { stats } = useStats()

  const isLoading = expLoading || payLoading

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Cargando finanzas...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4 bg-orange-50 border-orange-100">
          <p className="text-xs text-orange-800 uppercase font-bold">
            Gastos Operativos (Generales)
          </p>
          <p className="text-2xl font-bold text-orange-900 mt-1">
            Bs {stats.operationalExpenses}
          </p>
        </Card>
        <Card className="p-4 bg-purple-50 border-purple-100">
          <p className="text-xs text-purple-800 uppercase font-bold">Gastos Personales</p>
          <p className="text-2xl font-bold text-purple-900 mt-1">
            Bs {stats.personalExpenses}
          </p>
        </Card>
      </div>

      {/* Payment History */}
      <Card className="overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-sm">Historial de Pagos</h3>
        </div>
        {payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No hay pagos registrados.
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-white border-b border-gray-100 text-gray-400">
              <tr>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Inversor</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                  Monto
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {payments.map((pay) => (
                <tr key={pay.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {formatDate(pay.date)}
                  </td>
                  <td className="px-4 py-2 text-sm font-medium text-purple-700">
                    {pay.investor}
                  </td>
                  <td className="px-4 py-2 text-sm font-bold text-right text-gray-900">
                    Bs {pay.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Expenses List */}
      <Card className="overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-sm">Gastos Generales</h3>
          <Button size="sm" onClick={onAddExpense}>
            <Plus size={14} />
            Nuevo
          </Button>
        </div>
        {expenses.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No hay gastos registrados.
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-white border-b border-gray-100 text-gray-400">
              <tr>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Concepto</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                  Monto
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {formatDate(exp.date)}
                  </td>
                  <td className="px-4 py-2">
                    <p className="text-sm font-medium text-gray-900">{exp.description}</p>
                    <Badge
                      color={exp.category === 'operational' ? 'orange' : 'purple'}
                      className="mt-1"
                    >
                      {exp.category === 'operational' ? 'NEGOCIO' : 'PERSONAL'}
                    </Badge>
                  </td>
                  <td className="px-4 py-2 text-sm font-bold text-right">
                    - Bs {exp.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
