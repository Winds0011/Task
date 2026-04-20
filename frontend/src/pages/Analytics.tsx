import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { useAnalyticsOverview, useDailyStats, useCampaignStats } from '@/hooks/useAnalytics';
import { StatCard } from '@/components/ui/StatCard';
import { Send, Eye, MessageSquare, TrendingUp, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const PERIOD_OPTIONS = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
] as const;

export default function Analytics() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const { data: overview } = useAnalyticsOverview(period);
  const { data: dailyStats } = useDailyStats(30);
  const { data: campaignStats } = useCampaignStats();

  const chartData = dailyStats?.map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Sent: d.sent,
    Opened: d.opened,
    Replied: d.replied,
    'Deals Won': d.dealClosed,
    Rejected: d.rejected,
  })) ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Analytics</h1>
          <p className="text-gray-500 text-sm mt-1">Detailed performance metrics</p>
        </div>
        <div className="flex gap-2 bg-gray-800/60 p-1 rounded-xl border border-gray-700">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPeriod(opt.value)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${period === opt.value ? 'bg-brand-500 text-white' : 'text-gray-400 hover:text-gray-100'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Emails Sent" value={overview?.emailsSent ?? 0} icon={<Send size={18} />} color="blue" />
        <StatCard title="Opened" value={overview?.opened ?? 0} icon={<Eye size={18} />} color="indigo" />
        <StatCard title="Replied" value={overview?.replied ?? 0} icon={<MessageSquare size={18} />} color="green" />
        <StatCard title="Open Rate" value={`${overview?.openRate ?? 0}%`} icon={<TrendingUp size={18} />} color="yellow" />
        <StatCard title="Deals Closed" value={overview?.dealsClosed ?? 0} icon={<CheckCircle size={18} />} color="emerald" />
        <StatCard title="Rejected" value={overview?.rejected ?? 0} icon={<XCircle size={18} />} color="red" />
      </div>

      {/* Daily volume chart */}
      <div className="card p-6">
        <h3 className="text-base font-semibold text-gray-100 mb-1">Email Volume — Last 30 Days</h3>
        <p className="text-xs text-gray-500 mb-5">Daily breakdown of all email activity</p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} barGap={2}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} interval={4} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }} />
            <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-gray-400">{v}</span>} />
            <Bar dataKey="Sent" fill="#6366f1" radius={[3, 3, 0, 0]} />
            <Bar dataKey="Opened" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            <Bar dataKey="Replied" fill="#22c55e" radius={[3, 3, 0, 0]} />
            <Bar dataKey="Deals Won" fill="#10b981" radius={[3, 3, 0, 0]} />
            <Bar dataKey="Rejected" fill="#ef4444" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Trend line chart */}
      <div className="card p-6">
        <h3 className="text-base font-semibold text-gray-100 mb-1">Open & Reply Rate Trends</h3>
        <p className="text-xs text-gray-500 mb-5">Engagement trends over 30 days</p>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} interval={4} />
            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }} />
            <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-gray-400">{v}</span>} />
            <Line type="monotone" dataKey="Opened" stroke="#6366f1" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Replied" stroke="#22c55e" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Campaign performance table */}
      {campaignStats && campaignStats.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800">
            <h3 className="font-semibold text-gray-100">Campaign Performance</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Campaign</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Sent</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Opened</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Replied</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Open%</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Reply%</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Closed</th>
              </tr>
            </thead>
            <tbody>
              {campaignStats.map((c) => (
                <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-gray-200">{c.name}</p>
                    <p className="text-xs text-gray-500 capitalize">{c.status}</p>
                  </td>
                  <td className="px-5 py-3.5 text-right text-gray-400">{c.sent}</td>
                  <td className="px-5 py-3.5 text-right text-gray-400">{c.opened}</td>
                  <td className="px-5 py-3.5 text-right text-gray-400">{c.replied}</td>
                  <td className="px-5 py-3.5 text-right">
                    <span className={cn('text-sm font-medium', c.openRate >= 20 ? 'text-green-400' : c.openRate >= 10 ? 'text-yellow-400' : 'text-red-400')}>
                      {c.openRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className={cn('text-sm font-medium', c.replyRate >= 5 ? 'text-green-400' : c.replyRate >= 2 ? 'text-yellow-400' : 'text-red-400')}>
                      {c.replyRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right text-emerald-400 font-medium">{c.closed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
