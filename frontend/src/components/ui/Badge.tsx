import React from 'react';
import { cn } from '@/lib/utils';
import { TAG_COLORS, STATUS_COLORS } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'tag' | 'status';
  value?: string;
}

export function Badge({ children, className, variant = 'default', value }: BadgeProps) {
  const colorMap = variant === 'tag' ? TAG_COLORS : variant === 'status' ? STATUS_COLORS : {};
  const colorClass = value ? colorMap[value] : '';
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', colorClass, className)}>
      {children}
    </span>
  );
}

export function TagBadge({ tag }: { tag: string }) {
  return <Badge variant="tag" value={tag}>{tag.replace('_', ' ')}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge variant="status" value={status}>{status.replace('_', ' ')}</Badge>;
}

export function ValidityBadge({ validity }: { validity: string }) {
  const colors: Record<string, string> = {
    valid: 'bg-green-500/20 text-green-400 border border-green-500/30',
    invalid: 'bg-red-500/20 text-red-400 border border-red-500/30',
    risky: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
    unknown: 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
  };
  return <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', colors[validity] || colors.unknown)}>{validity}</span>;
}
