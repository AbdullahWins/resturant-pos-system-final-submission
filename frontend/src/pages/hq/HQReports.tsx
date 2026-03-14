import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, outletsApi } from '../../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CURRENCY } from '../../config';

const COLORS = ['#f97316', '#fb923c', '#fdba74', '#fed7aa', '#ffedd5'];

export default function HQReports() {
  const [selectedOutlet, setSelectedOutlet] = useState('');

  const { data: outlets } = useQuery({ queryKey: ['outlets'], queryFn: () => outletsApi.list().then(r => r.data.data) });
  const { data: revenue, isLoading: revLoading } = useQuery({ queryKey: ['revenue'], queryFn: () => reportsApi.revenue().then(r => r.data.data) });
  const { data: topItems, isLoading: topLoading } = useQuery({
    queryKey: ['top-items', selectedOutlet],
    queryFn: () => reportsApi.topItems(selectedOutlet || undefined).then(r => r.data.data),
  });

  const revenueChartData = revenue?.map(r => ({
    name: r.outlet_name,
    revenue: Number(r.total_revenue),
  }));

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>

      {/* Revenue Chart */}
      <Card title="Revenue by Outlet">
        {revLoading ? <LoadingSpinner /> : (
          <div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={revenueChartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${CURRENCY}${v}`} />
                <Tooltip formatter={(v: number) => `${CURRENCY} ${v.toFixed(2)}`} />
                <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
                  {revenueChartData?.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <table className="w-full text-sm mt-4">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Outlet</th>
                  <th className="pb-2 font-medium text-right">Transactions</th>
                  <th className="pb-2 font-medium text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {revenue?.map(r => (
                  <tr key={r.outlet_id}>
                    <td className="py-2 font-medium">{r.outlet_name}</td>
                    <td className="py-2 text-right text-gray-600">{r.transaction_count}</td>
                    <td className="py-2 text-right font-semibold text-orange-600">{CURRENCY} {Number(r.total_revenue).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Top Items */}
      <Card title="Top 5 Selling Items"
        actions={
          <select value={selectedOutlet} onChange={e => setSelectedOutlet(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500">
            <option value="">All Outlets</option>
            {outlets?.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        }>
        {topLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                {!selectedOutlet && <th className="pb-3 font-medium">Outlet</th>}
                <th className="pb-3 font-medium">Item</th>
                <th className="pb-3 font-medium text-right">Qty Sold</th>
                {selectedOutlet && <th className="pb-3 font-medium text-right">Revenue</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topItems?.map((item, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  {!selectedOutlet && <td className="py-3 text-gray-600">{item.outlet_name}</td>}
                  <td className="py-3 font-medium">{item.menu_item_name}</td>
                  <td className="py-3 text-right font-semibold">{item.total_quantity}</td>
                  {selectedOutlet && <td className="py-3 text-right text-orange-600">{CURRENCY} {Number(item.total_revenue).toFixed(2)}</td>}
                </tr>
              ))}
              {!topItems?.length && <tr><td colSpan={4} className="py-8 text-center text-gray-400">No sales data</td></tr>}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
