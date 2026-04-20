import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));
}

export function formatRelative(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return formatDate(date);
}

export const TAG_COLORS: Record<string, string> = {
  hot: 'badge-hot',
  cold: 'badge-cold',
  follow_up: 'badge-follow_up',
  prospect: 'badge-prospect',
  customer: 'badge-customer',
  churned: 'badge-churned',
};

export const STATUS_COLORS: Record<string, string> = {
  sent: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  opened: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
  replied: 'bg-green-500/20 text-green-400 border border-green-500/30',
  no_response: 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
  deal_closed: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
  rejected: 'bg-red-500/20 text-red-400 border border-red-500/30',
};
