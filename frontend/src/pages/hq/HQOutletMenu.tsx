import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { outletMenuApi, menuApi, outletsApi } from '../../api';
import { MenuItem, OutletMenuItem } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CURRENCY } from '../../config';

export default function HQOutletMenu() {
  const { outletId } = useParams<{ outletId: string }>();
  const qc = useQueryClient();
  const [assignModal, setAssignModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<OutletMenuItem | null>(null);
  const [priceOverride, setPriceOverride] = useState('');
  const [selectedMenuItemId, setSelectedMenuItemId] = useState('');
  const [assignPrice, setAssignPrice] = useState('');

  const { data: outlet } = useQuery({
    queryKey: ['outlet', outletId],
    queryFn: () => outletsApi.get(outletId!).then(r => r.data.data),
  });

  const { data: outletMenu, isLoading } = useQuery({
    queryKey: ['outlet-menu', outletId],
    queryFn: () => outletMenuApi.list(outletId!).then(r => r.data.data),
  });

  const { data: allMenuItems } = useQuery({
    queryKey: ['menu'],
    queryFn: () => menuApi.list().then(r => r.data.data),
  });

  const assignedIds = new Set(outletMenu?.map(i => i.menu_item_id) ?? []);
  const unassigned = allMenuItems?.filter(i => !assignedIds.has(i.id) && i.is_active) ?? [];

  const assignMutation = useMutation({
    mutationFn: () => outletMenuApi.assign(outletId!, selectedMenuItemId, assignPrice ? parseFloat(assignPrice) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlet-menu', outletId] }); toast.success('Item assigned'); setAssignModal(false); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ data }: { data: Partial<OutletMenuItem> }) =>
      outletMenuApi.update(outletId!, selectedItem!.menu_item_id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlet-menu', outletId] }); toast.success('Updated'); setEditModal(false); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const removeMutation = useMutation({
    mutationFn: (menuItemId: string) => outletMenuApi.remove(outletId!, menuItemId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlet-menu', outletId] }); toast.success('Removed'); },
  });

  const openEdit = (item: OutletMenuItem) => {
    setSelectedItem(item);
    setPriceOverride(item.price_override != null ? String(item.price_override) : '');
    setEditModal(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/hq/outlets" className="text-gray-500 hover:text-gray-700">← Outlets</Link>
        <h1 className="text-2xl font-bold text-gray-900">Menu: {outlet?.name}</h1>
      </div>

      <div className="flex justify-end">
        <Button onClick={() => { setSelectedMenuItemId(''); setAssignPrice(''); setAssignModal(true); }} disabled={unassigned.length === 0}>
          + Assign Item
        </Button>
      </div>

      <Card>
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-3 font-medium">Item</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium text-right">Base Price</th>
                <th className="pb-3 font-medium text-right">Override Price</th>
                <th className="pb-3 font-medium text-right">Effective Price</th>
                <th className="pb-3 font-medium">Available</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {outletMenu?.map(item => (
                <tr key={item.menu_item_id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium">{item.name}</td>
                  <td className="py-3 text-gray-600">{item.category}</td>
                  <td className="py-3 text-right">{CURRENCY} {Number(item.base_price).toFixed(2)}</td>
                  <td className="py-3 text-right">{item.price_override != null ? `${CURRENCY} ${Number(item.price_override).toFixed(2)}` : '-'}</td>
                  <td className="py-3 text-right font-semibold text-orange-600">{CURRENCY} {Number(item.effective_price).toFixed(2)}</td>
                  <td className="py-3"><Badge variant={item.is_available ? 'green' : 'red'}>{item.is_available ? 'Yes' : 'No'}</Badge></td>
                  <td className="py-3 text-right space-x-2">
                    <button onClick={() => openEdit(item)} className="text-gray-600 hover:text-gray-900 text-xs">Edit</button>
                    <button onClick={() => { if (confirm('Remove from outlet?')) removeMutation.mutate(item.menu_item_id); }} className="text-red-600 text-xs">Remove</button>
                  </td>
                </tr>
              ))}
              {!outletMenu?.length && <tr><td colSpan={7} className="py-8 text-center text-gray-400">No items assigned</td></tr>}
            </tbody>
          </table>
        )}
      </Card>

      {/* Assign Modal */}
      <Modal isOpen={assignModal} onClose={() => setAssignModal(false)} title="Assign Menu Item"
        footer={<><Button variant="secondary" onClick={() => setAssignModal(false)}>Cancel</Button>
          <Button onClick={() => assignMutation.mutate()} isLoading={assignMutation.isPending} disabled={!selectedMenuItemId}>Assign</Button></>}>
        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Menu Item</label>
            <select value={selectedMenuItemId} onChange={e => setSelectedMenuItemId(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              <option value="">Select item...</option>
              {unassigned.map((i: MenuItem) => (
                <option key={i.id} value={i.id}>{i.name} ({CURRENCY} {Number(i.base_price).toFixed(2)})</option>
              ))}
            </select>
          </div>
          <Input label="Price Override (optional)" type="number" step="0.01" value={assignPrice}
            onChange={e => setAssignPrice(e.target.value)} placeholder="Leave blank to use base price" />
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title={`Edit: ${selectedItem?.name}`}
        footer={<><Button variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button>
          <Button onClick={() => updateMutation.mutate({ data: { price_override: priceOverride ? parseFloat(priceOverride) : null, is_available: selectedItem?.is_available } })} isLoading={updateMutation.isPending}>Save</Button></>}>
        <div className="space-y-4">
          <Input label={`Price Override (${CURRENCY})`} type="number" step="0.01" value={priceOverride}
            onChange={e => setPriceOverride(e.target.value)} placeholder="Leave blank to use base price" />
          <div className="flex items-center gap-3">
            <input type="checkbox" id="is_available" checked={selectedItem?.is_available ?? true}
              onChange={e => setSelectedItem(s => s ? { ...s, is_available: e.target.checked } : s)}
              className="w-4 h-4 rounded border-gray-300 text-orange-500" />
            <label htmlFor="is_available" className="text-sm font-medium text-gray-700">Available for sale</label>
          </div>
        </div>
      </Modal>
    </div>
  );
}
