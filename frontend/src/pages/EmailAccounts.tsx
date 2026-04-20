import React, { useState } from 'react';
import { Plus, Mail, Trash2, Edit2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { EmailAccount, EmailProvider } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { formatRelative } from '@/lib/utils';
import toast from 'react-hot-toast';

interface AForm { emailAddress: string; provider: EmailProvider; displayName: string; dailyLimit: number; }
const EMPTY: AForm = { emailAddress: '', provider: 'gmail', displayName: '', dailyLimit: 500 };

const PROVIDER_ICONS: Record<EmailProvider, string> = { gmail: 'G', outlook: 'O', other: '@' };

export default function EmailAccounts() {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<EmailAccount | null>(null);
  const [form, setForm] = useState<AForm>(EMPTY);
  const qc = useQueryClient();

  const { data: accounts, isLoading } = useQuery({
    queryKey: ['email-accounts'],
    queryFn: async () => {
      const { data } = await api.get('/email-accounts');
      return data.data as EmailAccount[];
    },
  });

  const createAccount = useMutation({
    mutationFn: (body: AForm) => api.post('/email-accounts', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['email-accounts'] }); toast.success('Account added'); setShowModal(false); },
    onError: () => toast.error('Failed to add account'),
  });

  const updateAccount = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Partial<AForm> & { isActive?: boolean }) => api.put(`/email-accounts/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['email-accounts'] }); toast.success('Account updated'); setShowModal(false); },
  });

  const deleteAccount = useMutation({
    mutationFn: (id: string) => api.delete(`/email-accounts/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['email-accounts'] }); toast.success('Account deleted'); },
  });

  const openCreate = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (a: EmailAccount) => {
    setEditing(a);
    setForm({ emailAddress: a.emailAddress, provider: a.provider, displayName: a.displayName || '', dailyLimit: a.dailyLimit });
    setShowModal(true);
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateAccount.mutate({ id: editing.id, ...form });
    else createAccount.mutate(form);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Email Accounts</h1>
          <p className="text-gray-500 text-sm mt-1">Manage sending addresses for your campaigns</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus size={14} /> Add Account</Button>
      </div>

      {/* Info banner */}
      <div className="card p-4 border-brand-500/20 bg-brand-500/5">
        <p className="text-sm text-brand-300">
          <strong>Note:</strong> These accounts are used for tracking reference only. To actually send emails, configure Gmail OAuth or use GMass. Tracking pixels are injected into emails you send manually through Gmail.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-36 animate-pulse bg-gray-800" />)}
        </div>
      ) : accounts?.length === 0 ? (
        <div className="card py-20 text-center text-gray-600">
          <Mail size={40} className="mx-auto mb-4 text-gray-700" />
          <p>No email accounts added yet.</p>
          <button onClick={openCreate} className="text-brand-400 hover:underline text-sm mt-1">Add your first account →</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts?.map((account) => (
            <div key={account.id} className="card p-5 flex flex-col gap-4 hover:border-gray-700 transition-colors group">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${account.provider === 'gmail' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : account.provider === 'outlook' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-gray-700 text-gray-400 border border-gray-600'}`}>
                    {PROVIDER_ICONS[account.provider]}
                  </div>
                  <div>
                    <p className="font-medium text-gray-200">{account.displayName || account.emailAddress}</p>
                    {account.displayName && <p className="text-xs text-gray-500">{account.emailAddress}</p>}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(account)} className="p-1.5 text-gray-600 hover:text-brand-400 rounded hover:bg-brand-500/10"><Edit2 size={14} /></button>
                  <button onClick={() => deleteAccount.mutate(account.id)} className="p-1.5 text-gray-600 hover:text-red-400 rounded hover:bg-red-500/10"><Trash2 size={14} /></button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Daily limit: <strong className="text-gray-300">{account.dailyLimit}</strong> emails</span>
                <span>{account._count?.emailLogs ?? 0} sent total</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-800">
                <span className={`text-xs font-medium ${account.isActive ? 'text-green-400' : 'text-gray-500'}`}>
                  {account.isActive ? '● Active' : '○ Inactive'}
                </span>
                <button
                  onClick={() => updateAccount.mutate({ id: account.id, isActive: !account.isActive })}
                  className="text-gray-500 hover:text-gray-300 transition-colors"
                >
                  {account.isActive ? <ToggleRight size={22} className="text-brand-400" /> : <ToggleLeft size={22} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Email Account' : 'Add Email Account'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Email Address *" type="email" value={form.emailAddress} onChange={(e) => setForm({ ...form, emailAddress: e.target.value })} placeholder="you@gmail.com" required disabled={!!editing} />
          <Select label="Provider" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value as EmailProvider })} options={[{ value: 'gmail', label: 'Gmail' }, { value: 'outlook', label: 'Outlook' }, { value: 'other', label: 'Other' }]} />
          <Input label="Display Name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Work Gmail" />
          <Input label="Daily Send Limit" type="number" min={1} max={2000} value={form.dailyLimit} onChange={(e) => setForm({ ...form, dailyLimit: parseInt(e.target.value) })} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={createAccount.isPending || updateAccount.isPending}>{editing ? 'Update' : 'Add'} Account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
