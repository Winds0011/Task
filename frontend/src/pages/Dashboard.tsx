import React, { useState } from 'react';
import { Users, Mail, TrendingUp, CheckCircle, XCircle, Clock, Send, Eye } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { StatCard } from '@/components/ui/StatCard';
import { useAnalyticsOverview, useDailyStats, useLeadsByTag } from '@/hooks/useAnalytics';
import { formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

const PERIOD_OPTIONS = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
] as const;

const PIE_COLORS = ['#ef4444', '#3b82f6', '#eab308', '#a855f7', '#22c55e', '#6b7280'];

export default function Dashboard() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const { user } = useAuthStore();
  const { data: overview, isLoading } = useAnalyticsOverview(period);
  const { data: dailyStats } = useDailyStats(14);
  const { data: tagData } = useLeadsByTag();

  const chartData = dailyStats?.slice(-14).map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Sent: d.sent,
    Opened: d.opened,
    Replied: d.replied,
  })) ?? [];

  const pieData = tagData?.map((d) => ({ name: d.tag.replace('_', ' '), value: d.count })) ?? [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">{formatDate(new Date())} — Here's your outreach overview</p>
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

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Leads" value={isLoading ? '—' : overview?.totalLeads ?? 0} icon={<Users size={20} />} color="indigo" />
        <StatCard title="Emails Sent" value={isLoading ? '—' : overview?.emailsSent ?? 0} subtitle={`Period: ${period}`} icon={<Send size={20} />} color="blue" />
        <StatCard title="Open Rate" value={isLoading ? '—' : `${overview?.openRate ?? 0}%`} subtitle={`${overview?.opened ?? 0} opened`} icon={<Eye size={20} />} color="yellow" />
        <StatCard title="Reply Rate" value={isLoading ? '—' : `${overview?.replyRate ?? 0}%`} subtitle={`${overview?.replied ?? 0} replied`} icon={<TrendingUp size={20} />} color="green" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Deals Closed" value={isLoading ? '—' : overview?.dealsClosed ?? 0} icon={<CheckCircle size={20} />} color="emerald" />
        <StatCard title="Rejected" value={isLoading ? '—' : overview?.rejected ?? 0} icon={<XCircle size={20} />} color="red" />
        <StatCard title="No Response" value={isLoading ? '—' : overview?.noResponse ?? 0} icon={<Clock size={20} />} color="yellow" />
        <StatCard title="Emails Opened" value={isLoading ? '—' : overview?.opened ?? 0} icon={<Mail size={20} />} color="blue" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Area chart */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-base font-semibold text-gray-100 mb-1">Email Activity (Last 14 Days)</h3>
          <p className="text-xs text-gray-500 mb-5">Sent, opened, and replied trends</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gSent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gOpened" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gReplied" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#f9fafb', fontSize: '12px' }} />
              <Area type="monotone" dataKey="Sent" stroke="#6366f1" fill="url(#gSent)" strokeWidth={2} />
              <Area type="monotone" dataKey="Opened" stroke="#3b82f6" fill="url(#gOpened)" strokeWidth={2} />
              <Area type="monotone" dataKey="Replied" stroke="#22c55e" fill="url(#gReplied)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="card p-6">
          <h3 className="text-base font-semibold text-gray-100 mb-1">Leads by Tag</h3>
          <p className="text-xs text-gray-500 mb-5">Distribution of lead status</p>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-gray-400">{v}</span>} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px', color: '#f9fafb' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-gray-600 text-sm">No data yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
