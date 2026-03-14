import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { outletsApi, outletUserApi } from '../../api';
import { Outlet } from '../../types';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const emptyForm = { name: '', address: '', code: '' };
const emptyUserForm = { email: '', password: '', confirmPassword: '' };

export default function HQOutlets() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Outlet | null>(null);
  const [form, setForm] = useState(emptyForm);

  // User modal state
  const [userModalOutlet, setUserModalOutlet] = useState<Outlet | null>(null);
  const [userForm, setUserForm] = useState(emptyUserForm);

  const { data: outlets, isLoading } = useQuery({
    queryKey: ['outlets'],
    queryFn: () => outletsApi.list().then(r => r.data.data),
  });

  // Fetch existing user when user modal opens
  const { data: existingUser, isLoading: userLoading } = useQuery({
    queryKey: ['outlet-user', userModalOutlet?.id],
    queryFn: () => outletUserApi.get(userModalOutlet!.id).then(r => r.data.data),
    enabled: !!userModalOutlet,
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) => outletsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlets'] }); toast.success('Outlet created'); closeModal(); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Outlet> }) => outletsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlets'] }); toast.success('Outlet updated'); closeModal(); },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => outletsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['outlets'] }); toast.success('Outlet deleted'); },
    onError: () => toast.error('Cannot delete outlet'),
  });

  const upsertUserMutation = useMutation({
    mutationFn: ({ outletId, data }: { outletId: string; data: { email: string; password?: string } }) =>
      outletUserApi.upsert(outletId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outlet-user', userModalOutlet?.id] });
      toast.success(existingUser ? 'User updated' : 'User created');
      setUserModalOutlet(null);
    },
    onError: (e: unknown) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Error'),
  });

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (o: Outlet) => { setEditing(o); setForm({ name: o.name, address: o.address, code: o.code }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditing(null); };

  const openUserModal = (o: Outlet) => {
    setUserModalOutlet(o);
    setUserForm(emptyUserForm);
  };

  const handleSubmit = () => {
    if (!form.name || !form.address || !form.code) return toast.error('All fields required');
    if (editing) updateMutation.mutate({ id: editing.id, data: form });
    else createMutation.mutate(form);
  };

  const handleUserSubmit = () => {
    if (!userModalOutlet) return;
    if (!userForm.email) return toast.error('Email is required');
    if (!existingUser && !userForm.password) return toast.error('Password is required for new user');
    if (userForm.password && userForm.password !== userForm.confirmPassword) return toast.error('Passwords do not match');
    if (userForm.password && userForm.password.length < 6) return toast.error('Password must be at least 6 characters');
    const payload: { email: string; password?: string } = { email: userForm.email };
    if (userForm.password) payload.password = userForm.password;
    upsertUserMutation.mutate({ outletId: userModalOutlet.id, data: payload });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Outlets</h1>
        <Button onClick={openCreate}>+ New Outlet</Button>
      </div>

      <Card>
        {isLoading ? <LoadingSpinner /> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Code</th>
                <th className="pb-3 font-medium">Address</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {outlets?.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium">{o.name}</td>
                  <td className="py-3 text-gray-600 font-mono">{o.code}</td>
                  <td className="py-3 text-gray-600">{o.address}</td>
                  <td className="py-3">
                    <Badge variant={o.is_active ? 'green' : 'red'}>{o.is_active ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="py-3 text-right space-x-3">
                    <Link to={`/hq/outlets/${o.id}/menu`} className="text-blue-600 hover:underline text-xs">Menu</Link>
                    <button onClick={() => openUserModal(o)} className="text-purple-600 hover:text-purple-800 text-xs">Login</button>
                    <button onClick={() => openEdit(o)} className="text-gray-600 hover:text-gray-900 text-xs">Edit</button>
                    <button onClick={() => { if (confirm('Delete outlet?')) deleteMutation.mutate(o.id); }} className="text-red-600 hover:text-red-800 text-xs">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Outlet create/edit modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={editing ? 'Edit Outlet' : 'New Outlet'}
        footer={<><Button variant="secondary" onClick={closeModal}>Cancel</Button><Button onClick={handleSubmit} isLoading={isSubmitting}>Save</Button></>}>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Downtown Outlet" />
          <Input label="Code" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="DT-01" />
          <Input label="Address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="123 Main St" />
        </div>
      </Modal>

      {/* Outlet user login modal */}
      <Modal
        isOpen={!!userModalOutlet}
        onClose={() => setUserModalOutlet(null)}
        title={`Login Credentials — ${userModalOutlet?.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setUserModalOutlet(null)}>Cancel</Button>
            <Button onClick={handleUserSubmit} isLoading={upsertUserMutation.isPending}>
              {existingUser ? 'Update' : 'Create'} Login
            </Button>
          </>
        }
      >
        {userLoading ? <LoadingSpinner size="sm" /> : (
          <div className="space-y-4">
            {existingUser && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                Current login: <span className="font-semibold">{existingUser.email}</span>
              </div>
            )}
            <Input
              label="Email"
              type="email"
              value={userForm.email}
              onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))}
              placeholder={existingUser?.email ?? 'outlet@company.com'}
            />
            <Input
              label={existingUser ? 'New Password (leave blank to keep current)' : 'Password'}
              type="password"
              value={userForm.password}
              onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Min 6 characters"
            />
            {userForm.password && (
              <Input
                label="Confirm Password"
                type="password"
                value={userForm.confirmPassword}
                onChange={e => setUserForm(f => ({ ...f, confirmPassword: e.target.value }))}
                placeholder="Repeat password"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

