import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { outletsApi, reportsApi } from '../../api';
import { CURRENCY } from '../../config';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function HQDashboard() {
  const { data: outlets } = useQuery({ queryKey: ['outlets'], queryFn: () => outletsApi.list().then(r => r.data.data) });
  const { data: revenue, isLoading } = useQuery({ queryKey: ['revenue'], queryFn: () => reportsApi.revenue().then(r => r.data.data) });

  const totalRevenue = revenue?.reduce((s, r) => s + Number(r.total_revenue), 0) ?? 0;
  const totalTx = revenue?.reduce((s, r) => s + Number(r.transaction_count), 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">HQ Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="!p-0">
          <div className="p-6">
            <p className="text-sm text-gray-500">Total Outlets</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{outlets?.length ?? 0}</p>
          </div>
        </Card>
        <Card className="!p-0">
          <div className="p-6">
            <p className="text-sm text-gray-500">Total Revenue</p>
            <p className="text-3xl font-bold text-orange-600 mt-1">{CURRENCY} {totalRevenue.toFixed(2)}</p>
          </div>
        </Card>
        <Card className="!p-0">
          <div className="p-6">
            <p className="text-sm text-gray-500">Total Transactions</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{totalTx}</p>
          </div>
        </Card>
      </div>

      <Card title="Revenue by Outlet">
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-3 font-medium">Outlet</th>
                <th className="pb-3 font-medium text-right">Transactions</th>
                <th className="pb-3 font-medium text-right">Revenue</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {revenue?.map((r) => (
                <tr key={r.outlet_id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium">{r.outlet_name}</td>
                  <td className="py-3 text-right text-gray-600">{r.transaction_count}</td>
                  <td className="py-3 text-right font-semibold text-orange-600">{CURRENCY} {Number(r.total_revenue).toFixed(2)}</td>
                  <td className="py-3 text-right">
                    <Link to={`/hq/reports?outlet=${r.outlet_id}`} className="text-blue-600 hover:underline text-xs">
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
