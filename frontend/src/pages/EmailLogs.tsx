import React, { useState } from 'react';
import { Eye, MessageSquare, XCircle, CheckCircle, Clock, Mail } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { EmailLog, EmailStatus } from '@/types';
import { StatusBadge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { formatRelative } from '@/lib/utils';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'sent', label: 'Sent' },
  { value: 'opened', label: 'Opened' },
  { value: 'replied', label: 'Replied' },
  { value: 'no_response', label: 'No Response' },
  { value: 'deal_closed', label: 'Deal Closed' },
  { value: 'rejected', label: 'Rejected' },
];

const NEXT_STATUS: Record<EmailStatus, EmailStatus> = {
  sent: 'opened',
  opened: 'replied',
  replied: 'deal_closed',
  no_response: 'replied',
  deal_closed: 'deal_closed',
  rejected: 'rejected',
};

export default function EmailLogs() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['email-logs', statusFilter, page],
    queryFn: async () => {
      const { data } = await api.get('/email-logs', { params: { status: statusFilter || undefined, page, limit: 25 } });
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EmailStatus }) =>
      api.patch(`/email-logs/${id}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['email-logs'] }); toast.success('Status updated'); },
  });

  const logs: EmailLog[] = data?.data ?? [];
  const pagination = data?.pagination;

  const statusIcon = (status: EmailStatus) => {
    const icons: Record<EmailStatus, React.ReactNode> = {
      sent: <Mail size={13} className="text-blue-400" />,
      opened: <Eye size={13} className="text-indigo-400" />,
      replied: <MessageSquare size={13} className="text-green-400" />,
      no_response: <Clock size={13} className="text-gray-400" />,
      deal_closed: <CheckCircle size={13} className="text-emerald-400" />,
      rejected: <XCircle size={13} className="text-red-400" />,
    };
    return icons[status];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Email Logs</h1>
          <p className="text-gray-500 text-sm mt-1">{pagination?.total ?? 0} tracked emails</p>
        </div>
        <div className="w-48">
          <Select options={STATUS_OPTIONS} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} />
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Lead</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Subject</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">From</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Opens</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Sent</th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-800/50">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-5 py-3.5"><div className="h-4 bg-gray-800 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-16 text-gray-600">No email logs yet.</td></tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                <td className="px-5 py-3.5">
                  <p className="font-medium text-gray-200">{log.lead?.name}</p>
                  <p className="text-xs text-gray-500">{log.lead?.email}</p>
                </td>
                <td className="px-5 py-3.5 text-gray-400 max-w-[180px] truncate">{log.subject}</td>
                <td className="px-5 py-3.5 text-gray-500 text-xs">{log.emailAccount?.displayName || log.emailAccount?.emailAddress}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-1.5">
                    {statusIcon(log.status)}
                    <StatusBadge status={log.status} />
                  </div>
                </td>
                <td className="px-5 py-3.5 text-gray-400">{log.openCount > 0 ? `${log.openCount}×` : '—'}</td>
                <td className="px-5 py-3.5 text-gray-500 text-xs">{formatRelative(log.sentAt)}</td>
                <td className="px-5 py-3.5">
                  <Select
                    options={STATUS_OPTIONS.filter((o) => o.value)}
                    value={log.status}
                    onChange={(e) => updateStatus.mutate({ id: log.id, status: e.target.value as EmailStatus })}
                    className="text-xs py-1 px-2"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-gray-800">
            <p className="text-xs text-gray-500">Page {page} of {pagination.totalPages}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
