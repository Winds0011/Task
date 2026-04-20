import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { AnalyticsOverview, DailyStats, ApiResponse } from '@/types';

export function useAnalyticsOverview(period: 'day' | 'week' | 'month' = 'week') {
  return useQuery({
    queryKey: ['analytics', 'overview', period],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AnalyticsOverview>>('/analytics/overview', { params: { period } });
      return data.data;
    },
  });
}

export function useDailyStats(days = 30) {
  return useQuery({
    queryKey: ['analytics', 'daily', days],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DailyStats[]>>('/analytics/daily', { params: { days } });
      return data.data;
    },
  });
}

export function useCampaignStats() {
  return useQuery({
    queryKey: ['analytics', 'campaigns'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/campaigns');
      return data.data as {
        id: string; name: string; status: string;
        sent: number; opened: number; replied: number; closed: number;
        openRate: number; replyRate: number;
      }[];
    },
  });
}

export function useLeadsByTag() {
  return useQuery({
    queryKey: ['analytics', 'leads-by-tag'],
    queryFn: async () => {
      const { data } = await api.get('/analytics/leads-by-tag');
      return data.data as { tag: string; count: number }[];
    },
  });
}
