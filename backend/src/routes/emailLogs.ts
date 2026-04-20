import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError, sendPaginated } from '../utils/apiResponse';
import { EmailStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(String(req.query.page || '1'));
  const limit = parseInt(String(req.query.limit || '20'));
  const status = req.query.status as EmailStatus | undefined;
  const campaignId = req.query.campaignId as string | undefined;
  const leadId = req.query.leadId as string | undefined;

  const where: Record<string, unknown> = { userId: req.userId };
  if (status) where.status = status;
  if (campaignId) where.campaignId = campaignId;
  if (leadId) where.leadId = leadId;

  const [logs, total] = await Promise.all([
    prisma.emailLog.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { sentAt: 'desc' },
      include: {
        lead: { select: { id: true, name: true, email: true, company: true } },
        campaign: { select: { id: true, name: true } },
        emailAccount: { select: { id: true, emailAddress: true, displayName: true } },
      },
    }),
    prisma.emailLog.count({ where }),
  ]);

  sendPaginated(res, logs, total, page, limit);
});

router.patch('/:id/status', async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body as { status: EmailStatus };
  const log = await prisma.emailLog.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!log) { sendError(res, 'Email log not found', 404); return; }

  const updated = await prisma.emailLog.update({
    where: { id: log.id },
    data: {
      status,
      openedAt: status === EmailStatus.opened && !log.openedAt ? new Date() : log.openedAt,
      repliedAt: status === EmailStatus.replied && !log.repliedAt ? new Date() : log.repliedAt,
    },
  });
  sendSuccess(res, updated);
});

export default router;
