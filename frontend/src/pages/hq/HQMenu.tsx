import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { menuApi } from '../../api';
import { MenuItem } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { CURRENCY } from '../../config';

const emptyForm = { name: '', description: '', base_price: '', category: '' };

export default function HQMenu() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: items, isLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: () => menuApi.list().then(r => r.data.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string; description: string | null; base_price: number; category: string }) => menuApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu'] }); toast.success('Item created'); closeModal(); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MenuItem> }) => menuApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu'] }); toast.success('Item updated'); closeModal(); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => menuApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['menu'] }); toast.success('Item deleted'); },
  });

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({ name: item.name, description: item.description ?? '', base_price: String(item.base_price), category: item.category });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditing(null); };

  const handleSubmit = () => {
    if (!form.name || !form.category || !form.base_price) return toast.error('Name, category, and price are required');
    const price = parseFloat(form.base_price);
    if (isNaN(price) || price < 0) return toast.error('Invalid price');
    const data = { name: form.name, description: form.description || null, base_price: price, category: form.category };
    if (editing) updateMutation.mutate({ id: editing.id, data });
    else createMutation.mutate(data);
  };

  const categories = [...new Set(items?.map(i => i.category) ?? [])];
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Master Menu</h1>
        <Button onClick={openCreate}>+ Add Item</Button>
      </div>

      {categories.map(cat => (
        <Card key={cat} title={cat}>
          {isLoading ? <LoadingSpinner /> : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Description</th>
                  <th className="pb-3 font-medium text-right">Base Price</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items?.filter(i => i.category === cat).map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium">{item.name}</td>
                    <td className="py-3 text-gray-600">{item.description ?? '-'}</td>
                    <td className="py-3 text-right font-semibold">{CURRENCY} {Number(item.base_price).toFixed(2)}</td>
                    <td className="py-3"><Badge variant={item.is_active ? 'green' : 'red'}>{item.is_active ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="py-3 text-right space-x-2">
                      <button onClick={() => openEdit(item)} className="text-gray-600 hover:text-gray-900 text-xs">Edit</button>
                      <button onClick={() => { if (confirm('Delete item?')) deleteMutation.mutate(item.id); }} className="text-red-600 hover:text-red-800 text-xs">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      ))}

      {!isLoading && !categories.length && (
        <Card><p className="text-gray-500 text-center py-4">No menu items yet. Add the first one!</p></Card>
      )}

      <Modal isOpen={modalOpen} onClose={closeModal} title={editing ? 'Edit Menu Item' : 'New Menu Item'}
        footer={<><Button variant="secondary" onClick={closeModal}>Cancel</Button><Button onClick={handleSubmit} isLoading={isSubmitting}>Save</Button></>}>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nasi Lemak" />
          <Input label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="Rice, Noodles, Drinks..." />
          <Input label={`Base Price (${CURRENCY})`} type="number" step="0.01" value={form.base_price} onChange={e => setForm(f => ({ ...f, base_price: e.target.value }))} placeholder="8.50" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Description (optional)</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description..."
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" rows={3} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
