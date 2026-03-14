import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { inventoryApi, salesApi } from '../../api';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { outletQueryKeys } from '../../api/queryKeys';
import { CURRENCY } from '../../config';

export default function OutletDashboard() {
  const { user } = useAuth();
  const outletScope = user?.outletId ?? user?.id;

  const { data: inventory } = useQuery({
    queryKey: outletQueryKeys.inventory(outletScope),
    queryFn: () => inventoryApi.list().then(r => r.data.data),
    enabled: !!outletScope,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
  });
  const { data: sales, isLoading } = useQuery({
    queryKey: outletQueryKeys.sales(outletScope),
    queryFn: () => salesApi.list().then(r => r.data.data),
    enabled: !!outletScope,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
  });

  const todayRevenue = sales
    ?.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString())
    .reduce((sum, s) => sum + Number(s.total_amount), 0) ?? 0;

  const lowStock = inventory?.filter(i => i.quantity <= 5) ?? [];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Outlet Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="!p-0">
          <div className="p-6">
            <p className="text-sm text-gray-500">Today's Revenue</p>
            <p className="text-3xl font-bold text-orange-600 mt-1">{CURRENCY} {todayRevenue.toFixed(2)}</p>
          </div>
        </Card>
        <Card className="!p-0">
          <div className="p-6">
            <p className="text-sm text-gray-500">Today's Transactions</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">
              {sales?.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).length ?? 0}
            </p>
          </div>
        </Card>
        <Card className="!p-0">
          <div className="p-6 flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Low Stock Items</p>
              <p className="text-3xl font-bold text-red-600 mt-1">{lowStock.length}</p>
            </div>
            {lowStock.length > 0 && (
              <Link to="/outlet/inventory" className="text-xs text-orange-600 hover:underline mt-1">Manage →</Link>
            )}
          </div>
        </Card>
      </div>

      {lowStock.length > 0 && (
        <Card title="⚠️ Low Stock Alert">
          <div className="flex flex-wrap gap-2">
            {lowStock.map(i => (
              <div key={i.menu_item_id} className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm">
                <span className="font-medium">{i.menu_item_name}</span>
                <Badge variant="red">{i.quantity} left</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="Recent Sales">
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-3 font-medium">Receipt</th>
                <th className="pb-3 font-medium">Items</th>
                <th className="pb-3 font-medium text-right">Total</th>
                <th className="pb-3 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sales?.slice(0, 10).map(s => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="py-3 font-mono text-xs">{s.receipt_number}</td>
                  <td className="py-3 text-gray-600">{s.items.length} item(s)</td>
                  <td className="py-3 text-right font-semibold text-orange-600">{CURRENCY} {Number(s.total_amount).toFixed(2)}</td>
                  <td className="py-3 text-right text-gray-500 text-xs">{new Date(s.created_at).toLocaleTimeString()}</td>
                </tr>
              ))}
              {!sales?.length && <tr><td colSpan={4} className="py-8 text-center text-gray-400">No sales yet</td></tr>}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
