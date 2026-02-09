import { Card } from '@/components/ui/card'
import { useSales } from './sales-queries'
import { formatDate } from '@/lib/utils'

export default function SalesPage() {
  const { data: sales = [], isLoading } = useSales()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-sm">Cargando ventas...</div>
      </div>
    )
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
        <h3 className="font-bold text-sm">Historial Detallado de Ventas</h3>
      </div>
      {sales.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-400">
          No hay ventas registradas.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white border-b border-gray-100 text-gray-400">
              <tr>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Fecha</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold">Producto</th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                  Venta
                </th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                  Ganancia Total
                </th>
                <th className="px-4 py-2 text-[10px] uppercase font-semibold text-right">
                  Tu Parte
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {formatDate(sale.date)}
                  </td>
                  <td className="px-4 py-2">
                    <p className="text-sm font-medium text-gray-900">{sale.item_name}</p>
                    <div className="text-[10px] text-gray-500">
                      {sale.type === 'whole'
                        ? 'Botella'
                        : `Decant ${sale.decant_size}ml`}
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right text-sm font-medium">
                    Bs {sale.price}
                  </td>
                  <td className="px-4 py-2 text-right text-sm text-gray-600 font-medium">
                    Bs {Number(sale.profit).toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-right text-sm font-bold text-emerald-600">
                    Bs {Number(sale.split_owner_bs).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
