export type LeadTag = 'hot' | 'cold' | 'follow_up' | 'prospect' | 'customer' | 'churned';
export type EmailValidity = 'unknown' | 'valid' | 'invalid' | 'risky';
export type EmailStatus = 'sent' | 'opened' | 'no_response' | 'replied' | 'deal_closed' | 'rejected';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';
export type EmailProvider = 'gmail' | 'outlook' | 'other';

export interface Lead {
  id: string;
  name: string;
  company?: string;
  email: string;
  phone?: string;
  notes?: string;
  tag: LeadTag;
  emailValidity: EmailValidity;
  createdAt: string;
  updatedAt: string;
  _count?: { emailLogs: number };
  projects?: { project: { id: string; name: string; color: string } }[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
  _count?: { leads: number; campaigns: number };
}

export interface EmailAccount {
  id: string;
  emailAddress: string;
  provider: EmailProvider;
  displayName?: string;
  isActive: boolean;
  dailyLimit: number;
  createdAt: string;
  _count?: { emailLogs: number };
}

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  body: string;
  status: CampaignStatus;
  projectId: string;
  emailAccountId: string;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
  project?: { id: string; name: string; color: string };
  emailAccount?: { id: string; emailAddress: string; displayName?: string };
  _count?: { emailLogs: number };
}

export interface EmailLog {
  id: string;
  trackingId: string;
  subject: string;
  status: EmailStatus;
  leadId: string;
  campaignId?: string;
  emailAccountId: string;
  sentAt: string;
  openedAt?: string;
  repliedAt?: string;
  openCount: number;
  lead?: { id: string; name: string; email: string; company?: string };
  campaign?: { id: string; name: string };
  emailAccount?: { id: string; emailAddress: string; displayName?: string };
}

export interface AnalyticsOverview {
  totalLeads: number;
  emailsSent: number;
  opened: number;
  replied: number;
  openRate: number;
  replyRate: number;
  dealsClosed: number;
  rejected: number;
  noResponse: number;
  byStatus: Record<EmailStatus, number>;
}

export interface DailyStats {
  date: string;
  sent: number;
  opened: number;
  replied: number;
  dealClosed: number;
  rejected: number;
  noResponse: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
