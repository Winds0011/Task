import React, { useState } from 'react';
import { Plus, FolderKanban, Users, Mail, Trash2, Edit2 } from 'lucide-react';
import { useProjects, useCreateProject, useUpdateProject, useDeleteProject } from '@/hooks/useProjects';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Project } from '@/types';
import { formatRelative } from '@/lib/utils';

const COLORS = ['#6366f1', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#14b8a6', '#f97316'];

interface PForm { name: string; description: string; color: string; }
const EMPTY: PForm = { name: '', description: '', color: '#6366f1' };

export default function Projects() {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<PForm>(EMPTY);

  const { data: projects, isLoading } = useProjects();
  const create = useCreateProject();
  const update = useUpdateProject();
  const remove = useDeleteProject();

  const openCreate = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (p: Project) => { setEditing(p); setForm({ name: p.name, description: p.description || '', color: p.color }); setShowModal(true); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) update.mutate({ id: editing.id, ...form }, { onSuccess: () => setShowModal(false) });
    else create.mutate(form, { onSuccess: () => setShowModal(false) });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Projects</h1>
          <p className="text-gray-500 text-sm mt-1">Organise your outreach into projects</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus size={14} /> New Project</Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-40 animate-pulse bg-gray-800" />)}
        </div>
      ) : projects?.length === 0 ? (
        <div className="card py-24 text-center text-gray-600">
          <FolderKanban size={40} className="mx-auto mb-4 text-gray-700" />
          <p>No projects yet.</p>
          <button onClick={openCreate} className="text-brand-400 hover:underline text-sm mt-1">Create your first project →</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects?.map((project) => (
            <div key={project.id} className="card p-6 hover:border-gray-700 transition-colors group">
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${project.color}20`, border: `1px solid ${project.color}40` }}>
                  <FolderKanban size={18} style={{ color: project.color }} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(project)} className="p-1.5 text-gray-600 hover:text-brand-400 rounded-lg hover:bg-brand-500/10 transition-all"><Edit2 size={14} /></button>
                  <button onClick={() => remove.mutate(project.id)} className="p-1.5 text-gray-600 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-all"><Trash2 size={14} /></button>
                </div>
              </div>
              <h3 className="font-semibold text-gray-100 mb-1">{project.name}</h3>
              <p className="text-xs text-gray-500 mb-4 line-clamp-2">{project.description || 'No description'}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500 pt-3 border-t border-gray-800">
                <span className="flex items-center gap-1.5"><Users size={12} />{project._count?.leads ?? 0} leads</span>
                <span className="flex items-center gap-1.5"><Mail size={12} />{project._count?.campaigns ?? 0} campaigns</span>
                <span className="ml-auto">{formatRelative(project.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Project' : 'New Project'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Project Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="SaaS Outreach Q1" required />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this project about?" rows={3} />
          <div>
            <label className="text-sm font-medium text-gray-300 block mb-2">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{ backgroundColor: c, outline: form.color === c ? `2px solid ${c}` : 'none', outlineOffset: '2px' }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={create.isPending || update.isPending}>{editing ? 'Update' : 'Create'} Project</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
