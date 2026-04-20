import React, { useState } from 'react';
import { Search, Plus, Trash2, Edit2, CheckCircle, MoreVertical, Filter, Upload } from 'lucide-react';
import { useLeads, useCreateLead, useUpdateLead, useDeleteLead, useVerifyEmail } from '@/hooks/useLeads';
import { useProjects } from '@/hooks/useProjects';
import { TagBadge, ValidityBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { formatRelative } from '@/lib/utils';
import { Lead, LeadTag } from '@/types';

const TAG_OPTIONS = [
  { value: '', label: 'All Tags' },
  { value: 'hot', label: '🔥 Hot' },
  { value: 'cold', label: '🧊 Cold' },
  { value: 'follow_up', label: '📌 Follow Up' },
  { value: 'prospect', label: '🎯 Prospect' },
  { value: 'customer', label: '✅ Customer' },
  { value: 'churned', label: '❌ Churned' },
];

const TAG_SELECT_OPTIONS = TAG_OPTIONS.filter((t) => t.value).map((t) => ({ value: t.value, label: t.label }));

interface LeadForm {
  name: string; company: string; email: string; phone: string; notes: string; tag: LeadTag;
}

const EMPTY: LeadForm = { name: '', company: '', email: '', phone: '', notes: '', tag: 'cold' };

export default function Leads() {
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState<LeadForm>(EMPTY);

  const { data, isLoading } = useLeads({ search, tag: tagFilter || undefined, page, limit: 20 });
  const { data: projects } = useProjects();
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const verifyEmail = useVerifyEmail();

  const openCreate = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (lead: Lead) => {
    setEditing(lead);
    setForm({ name: lead.name, company: lead.company || '', email: lead.email, phone: lead.phone || '', notes: lead.notes || '', tag: lead.tag });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateLead.mutate({ id: editing.id, ...form }, { onSuccess: () => setShowModal(false) });
    else createLead.mutate(form, { onSuccess: () => setShowModal(false) });
  };

  const leads = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Leads</h1>
          <p className="text-gray-500 text-sm mt-1">{pagination?.total ?? 0} total contacts</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm"><Upload size={14} /> Import CSV</Button>
          <Button onClick={openCreate} size="sm"><Plus size={14} /> Add Lead</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by name, email, company..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            leftIcon={<Search size={15} />}
          />
        </div>
        <div className="w-48">
          <Select
            options={TAG_OPTIONS}
            value={tagFilter}
            onChange={(e) => { setTagFilter(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Company</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tag</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email Status</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Emails</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Added</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-800/50">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-5 py-3.5"><div className="h-4 bg-gray-800 rounded animate-pulse" style={{ width: `${60 + Math.random() * 40}%` }} /></td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-16 text-gray-600">No leads found. <button onClick={openCreate} className="text-brand-400 hover:underline">Add your first lead →</button></td></tr>
              ) : leads.map((lead) => (
                <tr key={lead.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 text-xs font-semibold flex-shrink-0">
                        {lead.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-200">{lead.name}</p>
                        <p className="text-xs text-gray-500">{lead.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400">{lead.company || '—'}</td>
                  <td className="px-5 py-3.5 text-gray-400 font-mono text-xs">{lead.email}</td>
                  <td className="px-5 py-3.5"><TagBadge tag={lead.tag} /></td>
                  <td className="px-5 py-3.5"><ValidityBadge validity={lead.emailValidity} /></td>
                  <td className="px-5 py-3.5 text-gray-400">{lead._count?.emailLogs ?? 0}</td>
                  <td className="px-5 py-3.5 text-gray-500 text-xs">{formatRelative(lead.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => verifyEmail.mutate(lead.id)} title="Verify email" className="p-1.5 text-gray-600 hover:text-green-400 transition-colors rounded-lg hover:bg-green-500/10">
                        <CheckCircle size={15} />
                      </button>
                      <button onClick={() => openEdit(lead)} className="p-1.5 text-gray-600 hover:text-brand-400 transition-colors rounded-lg hover:bg-brand-500/10">
                        <Edit2 size={15} />
                      </button>
                      <button onClick={() => deleteLead.mutate(lead.id)} className="p-1.5 text-gray-600 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-800">
            <p className="text-xs text-gray-500">Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, pagination.total)} of {pagination.total}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Lead' : 'Add New Lead'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" required />
            <Input label="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Acme Corp" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@acme.com" required />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1-555-0000" />
          </div>
          <Select label="Tag" value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value as LeadTag })} options={TAG_SELECT_OPTIONS} />
          <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Any notes about this lead..." rows={3} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={createLead.isPending || updateLead.isPending}>
              {editing ? 'Update Lead' : 'Add Lead'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
