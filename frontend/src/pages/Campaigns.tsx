import React, { useState } from 'react';
import { Plus, Mail, Play, Pause, Eye, Trash2, Clock, Users } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Campaign, CampaignStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { useProjects } from '@/hooks/useProjects';
import { formatRelative } from '@/lib/utils';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUS_CONFIG: Record<CampaignStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-gray-500/20 text-gray-400 border border-gray-500/30' },
  active: { label: 'Active', color: 'bg-green-500/20 text-green-400 border border-green-500/30' },
  paused: { label: 'Paused', color: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' },
  completed: { label: 'Completed', color: 'bg-blue-500/20 text-blue-400 border border-blue-500/30' },
  archived: { label: 'Archived', color: 'bg-gray-700/50 text-gray-500 border border-gray-700' },
};

interface CampaignForm {
  name: string; subject: string; body: string; projectId: string; emailAccountId: string;
}

const EMPTY: CampaignForm = { name: '', subject: '', body: '', projectId: '', emailAccountId: '' };

export default function Campaigns() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CampaignForm>(EMPTY);
  const qc = useQueryClient();
  const { data: projects } = useProjects();

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => {
      const { data } = await api.get('/campaigns');
      return data.data as Campaign[];
    },
  });

  const { data: emailAccounts } = useQuery({
    queryKey: ['email-accounts'],
    queryFn: async () => {
      const { data } = await api.get('/email-accounts');
      return data.data as { id: string; emailAddress: string; displayName?: string }[];
    },
  });

  const createCampaign = useMutation({
    mutationFn: (body: CampaignForm) => api.post('/campaigns', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); toast.success('Campaign created'); setShowModal(false); },
    onError: () => toast.error('Failed to create campaign'),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CampaignStatus }) => api.put(`/campaigns/${id}`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); toast.success('Campaign updated'); },
  });

  const deleteCampaign = useMutation({
    mutationFn: (id: string) => api.delete(`/campaigns/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['campaigns'] }); toast.success('Campaign deleted'); },
  });

  const projectOptions = [{ value: '', label: 'Select project' }, ...(projects?.map((p) => ({ value: p.id, label: p.name })) ?? [])];
  const accountOptions = [{ value: '', label: 'Select email account' }, ...(emailAccounts?.map((a) => ({ value: a.id, label: a.displayName || a.emailAddress })) ?? [])];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Campaigns</h1>
          <p className="text-gray-500 text-sm mt-1">{campaigns?.length ?? 0} total campaigns</p>
        </div>
        <Button onClick={() => { setForm(EMPTY); setShowModal(true); }} size="sm"><Plus size={14} /> New Campaign</Button>
      </div>

      {/* Cards grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="card p-5 h-48 animate-pulse bg-gray-800" />)}
        </div>
      ) : campaigns?.length === 0 ? (
        <div className="card py-24 text-center text-gray-600">
          No campaigns yet. <button onClick={() => setShowModal(true)} className="text-brand-400 hover:underline">Create your first →</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns?.map((campaign) => (
            <div key={campaign.id} className="card p-5 flex flex-col gap-4 hover:border-gray-700 transition-colors">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', STATUS_CONFIG[campaign.status].color)}>
                      {STATUS_CONFIG[campaign.status].label}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-100 truncate">{campaign.name}</h3>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{campaign.subject}</p>
                </div>
              </div>

              {campaign.project && (
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: campaign.project.color }} />
                  <span className="text-xs text-gray-400 truncate">{campaign.project.name}</span>
                </div>
              )}

              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1"><Mail size={12} />{campaign._count?.emailLogs ?? 0} emails</span>
                <span className="flex items-center gap-1"><Clock size={12} />{formatRelative(campaign.createdAt)}</span>
              </div>

              <div className="flex gap-2 pt-1 border-t border-gray-800">
                {campaign.status === 'active' ? (
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => updateStatus.mutate({ id: campaign.id, status: 'paused' })}>
                    <Pause size={12} /> Pause
                  </Button>
                ) : campaign.status === 'paused' || campaign.status === 'draft' ? (
                  <Button size="sm" className="flex-1" onClick={() => updateStatus.mutate({ id: campaign.id, status: 'active' })}>
                    <Play size={12} /> Activate
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" className="text-red-400 hover:bg-red-500/10" onClick={() => deleteCampaign.mutate(campaign.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create Campaign" size="lg">
        <form onSubmit={(e) => { e.preventDefault(); createCampaign.mutate(form); }} className="space-y-4">
          <Input label="Campaign Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Cold Outreach Q1" required />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Project *" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} options={projectOptions} />
            <Select label="From Email *" value={form.emailAccountId} onChange={(e) => setForm({ ...form, emailAccountId: e.target.value })} options={accountOptions} />
          </div>
          <Input label="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Quick question about {{company}}" required />
          <Textarea label="Email Body *" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Hi {{name}},&#10;&#10;I noticed that {{company}} is..." rows={6} required />
          <p className="text-xs text-gray-500">Use {'{{name}}'}, {'{{company}}'} as merge tags.</p>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={createCampaign.isPending}>Create Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
