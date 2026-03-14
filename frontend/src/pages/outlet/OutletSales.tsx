import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../api';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';
import { outletQueryKeys } from '../../api/queryKeys';
import { CURRENCY } from '../../config';

export default function OutletSales() {
  const { user } = useAuth();
  const outletScope = user?.outletId ?? user?.id;

  const { data: sales, isLoading } = useQuery({
    queryKey: outletQueryKeys.sales(outletScope),
    queryFn: () => salesApi.list().then(r => r.data.data),
    enabled: !!outletScope,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
  });

  const totalRevenue = sales?.reduce((s, sale) => s + Number(sale.total_amount), 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Sales History</h1>
        <div className="text-right">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-xl font-bold text-orange-600">{CURRENCY} {totalRevenue.toFixed(2)}</p>
        </div>
      </div>

      <Card>
        {isLoading ? <LoadingSpinner /> : (
          <div className="space-y-4">
            {sales?.map(sale => (
              <details key={sale.id} className="border border-gray-200 rounded-lg overflow-hidden">
                <summary className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50">
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm font-semibold text-gray-700">{sale.receipt_number}</span>
                    <span className="text-xs text-gray-500">{new Date(sale.created_at).toLocaleString()}</span>
                    <span className="text-xs text-gray-500">{sale.items.length} item(s)</span>
                  </div>
                  <span className="font-bold text-orange-600">{CURRENCY} {Number(sale.total_amount).toFixed(2)}</span>
                </summary>
                <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-gray-500 text-xs">
                        <th className="text-left pb-2 font-medium">Item</th>
                        <th className="text-right pb-2 font-medium">Qty</th>
                        <th className="text-right pb-2 font-medium">Unit Price</th>
                        <th className="text-right pb-2 font-medium">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sale.items.map(item => (
                        <tr key={item.id}>
                          <td className="py-1">{item.menu_item_name}</td>
                          <td className="py-1 text-right">{item.quantity}</td>
                          <td className="py-1 text-right">{CURRENCY} {Number(item.unit_price).toFixed(2)}</td>
                          <td className="py-1 text-right font-semibold">{CURRENCY} {Number(item.subtotal).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
            {!sales?.length && <p className="text-center text-gray-400 py-8">No sales recorded yet</p>}
          </div>
        )}
      </Card>
    </div>
  );
}
