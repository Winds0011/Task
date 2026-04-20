import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Lead, PaginatedResponse, ApiResponse } from '@/types';
import toast from 'react-hot-toast';

interface LeadFilters {
  page?: number;
  limit?: number;
  search?: string;
  tag?: string;
  projectId?: string;
}

export function useLeads(filters: LeadFilters = {}) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Lead>>('/leads', { params: filters });
      return data;
    },
  });
}

export function useLead(id: string) {
  return useQuery({
    queryKey: ['leads', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Lead>>(`/leads/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Lead> & { projectIds?: string[] }) => api.post('/leads', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); toast.success('Lead created'); },
    onError: () => toast.error('Failed to create lead'),
  });
}

export function useUpdateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Lead> & { id: string }) => api.put(`/leads/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); toast.success('Lead updated'); },
    onError: () => toast.error('Failed to update lead'),
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/leads/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); toast.success('Lead deleted'); },
    onError: () => toast.error('Failed to delete lead'),
  });
}

export function useVerifyEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/leads/${id}/verify-email`),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['leads', id] });
      qc.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Email verified');
    },
    onError: () => toast.error('Verification failed'),
  });
}
