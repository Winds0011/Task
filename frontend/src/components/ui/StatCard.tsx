import React from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  color?: 'indigo' | 'green' | 'yellow' | 'red' | 'blue' | 'emerald';
  className?: string;
}

const colorMap = {
  indigo: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  green: 'bg-green-500/10 text-green-400 border border-green-500/20',
  yellow: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  red: 'bg-red-500/10 text-red-400 border border-red-500/20',
  blue: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
};

export function StatCard({ title, value, subtitle, icon, trend, color = 'indigo', className }: StatCardProps) {
  return (
    <div className={cn('stat-card', className)}>
      <div className="flex items-start justify-between mb-4">
        <div className={cn('p-2.5 rounded-xl', colorMap[color])}>{icon}</div>
        {trend && (
          <span className={cn('text-xs font-medium px-2 py-1 rounded-lg', trend.value >= 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400')}>
            {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
          </span>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-100">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{title}</p>
      {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
    </div>
  );
}
