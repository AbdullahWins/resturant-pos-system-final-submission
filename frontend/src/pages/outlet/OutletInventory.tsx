import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { inventoryApi } from '../../api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { InventoryItem } from '../../types';
import { outletQueryKeys } from '../../api/queryKeys';
import { useAuth } from '../../contexts/AuthContext';

export default function OutletInventory() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState('');
  const outletScope = user?.outletId ?? user?.id;

  const { data: inventory, isLoading } = useQuery({
    queryKey: outletQueryKeys.inventory(outletScope),
    queryFn: () => inventoryApi.list().then(r => r.data.data),
    enabled: !!outletScope,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
  });

  const updateMutation = useMutation({
    mutationFn: ({ menuItemId, quantity }: { menuItemId: string; quantity: number }) =>
      inventoryApi.setStock(menuItemId, quantity),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: outletQueryKeys.inventory(outletScope) }),
        qc.invalidateQueries({ queryKey: outletQueryKeys.menuView(outletScope) }),
      ]);
      toast.success('Stock updated');
      setEditItem(null);
    },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const handleSave = () => {
    if (!editItem) return;
    const q = parseInt(qty, 10);
    if (isNaN(q) || q < 0) return toast.error('Invalid quantity');
    updateMutation.mutate({ menuItemId: editItem.menu_item_id, quantity: q });
  };

  const categories = [...new Set(inventory?.map(i => i.category) ?? [])];

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>

      {categories.map(cat => (
        <Card key={cat} title={cat}>
          {isLoading ? <LoadingSpinner /> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">Item</th>
                  <th className="pb-3 font-medium text-right">Quantity</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inventory?.filter(i => i.category === cat).map(item => (
                  <tr key={item.menu_item_id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium">{item.menu_item_name}</td>
                    <td className="py-3 text-right font-semibold">{item.quantity}</td>
                    <td className="py-3">
                      <Badge variant={item.quantity === 0 ? 'red' : item.quantity <= 5 ? 'yellow' : 'green'}>
                        {item.quantity === 0 ? 'Out of Stock' : item.quantity <= 5 ? 'Low Stock' : 'In Stock'}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <Button size="sm" variant="secondary" onClick={() => { setEditItem(item); setQty(String(item.quantity)); }}>
                        Update
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      ))}

      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title={`Update Stock: ${editItem?.menu_item_name}`}
        footer={<><Button variant="secondary" onClick={() => setEditItem(null)}>Cancel</Button>
          <Button onClick={handleSave} isLoading={updateMutation.isPending}>Update</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Current stock: <span className="font-semibold">{editItem?.quantity}</span></p>
          <Input label="New Quantity" type="number" min="0" value={qty} onChange={e => setQty(e.target.value)} autoFocus />
        </div>
      </Modal>
    </div>
  );
}
