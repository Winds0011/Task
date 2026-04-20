import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { sendSuccess } from '../utils/apiResponse';
import { EmailStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

function dateRange(period: string): Date {
  const d = new Date();
  if (period === 'week') d.setDate(d.getDate() - 7);
  else if (period === 'month') d.setMonth(d.getMonth() - 1);
  else d.setDate(d.getDate() - 1); // default: today
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /analytics/overview?period=day|week|month
router.get('/overview', async (req: AuthRequest, res: Response): Promise<void> => {
  const period = String(req.query.period || 'week');
  const since = dateRange(period);
  const uid = req.userId!;

  const [totalLeads, totalEmailLogs, byStatus, openedCount, repliedCount] = await Promise.all([
    prisma.lead.count({ where: { userId: uid } }),
    prisma.emailLog.count({ where: { userId: uid, sentAt: { gte: since } } }),
    prisma.emailLog.groupBy({
      by: ['status'],
      where: { userId: uid, sentAt: { gte: since } },
      _count: { status: true },
    }),
    prisma.emailLog.count({ where: { userId: uid, sentAt: { gte: since }, openedAt: { not: null } } }),
    prisma.emailLog.count({ where: { userId: uid, sentAt: { gte: since }, repliedAt: { not: null } } }),
  ]);

  const statusMap = Object.fromEntries(
    byStatus.map((s) => [s.status, s._count.status])
  ) as Record<EmailStatus, number>;

  sendSuccess(res, {
    totalLeads,
    emailsSent: totalEmailLogs,
    opened: openedCount,
    replied: repliedCount,
    openRate: totalEmailLogs ? Math.round((openedCount / totalEmailLogs) * 100) : 0,
    replyRate: totalEmailLogs ? Math.round((repliedCount / totalEmailLogs) * 100) : 0,
    dealsClosed: statusMap.deal_closed || 0,
    rejected: statusMap.rejected || 0,
    noResponse: statusMap.no_response || 0,
    byStatus: statusMap,
  });
});

// GET /analytics/daily?days=30
router.get('/daily', async (req: AuthRequest, res: Response): Promise<void> => {
  const days = Math.min(parseInt(String(req.query.days || '30')), 90);
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const logs = await prisma.emailLog.findMany({
    where: { userId: req.userId, sentAt: { gte: since } },
    select: { sentAt: true, status: true, openedAt: true, repliedAt: true },
  });

  // Group by date
  const grouped: Record<string, {
    date: string; sent: number; opened: number; replied: number;
    dealClosed: number; rejected: number; noResponse: number;
  }> = {};

  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    grouped[key] = { date: key, sent: 0, opened: 0, replied: 0, dealClosed: 0, rejected: 0, noResponse: 0 };
  }

  for (const log of logs) {
    const key = log.sentAt.toISOString().split('T')[0];
    if (!grouped[key]) continue;
    grouped[key].sent++;
    if (log.openedAt) grouped[key].opened++;
    if (log.repliedAt) grouped[key].replied++;
    if (log.status === 'deal_closed') grouped[key].dealClosed++;
    if (log.status === 'rejected') grouped[key].rejected++;
    if (log.status === 'no_response') grouped[key].noResponse++;
  }

  const result = Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date));
  sendSuccess(res, result);
});

// GET /analytics/campaigns
router.get('/campaigns', async (req: AuthRequest, res: Response): Promise<void> => {
  const campaigns = await prisma.campaign.findMany({
    where: { userId: req.userId },
    include: {
      _count: { select: { emailLogs: true } },
      emailLogs: {
        select: { status: true, openedAt: true, repliedAt: true },
      },
    },
  });

  const result = campaigns.map((c) => {
    const sent = c.emailLogs.length;
    const opened = c.emailLogs.filter((l) => l.openedAt).length;
    const replied = c.emailLogs.filter((l) => l.repliedAt).length;
    const closed = c.emailLogs.filter((l) => l.status === 'deal_closed').length;
    return {
      id: c.id,
      name: c.name,
      status: c.status,
      sent,
      opened,
      replied,
      closed,
      openRate: sent ? Math.round((opened / sent) * 100) : 0,
      replyRate: sent ? Math.round((replied / sent) * 100) : 0,
    };
  });

  sendSuccess(res, result);
});

// GET /analytics/leads-by-tag
router.get('/leads-by-tag', async (req: AuthRequest, res: Response): Promise<void> => {
  const data = await prisma.lead.groupBy({
    by: ['tag'],
    where: { userId: req.userId },
    _count: { tag: true },
  });
  sendSuccess(res, data.map((d) => ({ tag: d.tag, count: d._count.tag })));
});

export default router;
