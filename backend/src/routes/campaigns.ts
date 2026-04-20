import { Router, Response } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { CampaignStatus, EmailStatus } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { projectId } = req.query;
  const campaigns = await prisma.campaign.findMany({
    where: { userId: req.userId, ...(projectId && { projectId: String(projectId) }) },
    include: {
      project: { select: { id: true, name: true, color: true } },
      emailAccount: { select: { id: true, emailAddress: true, displayName: true } },
      _count: { select: { emailLogs: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  sendSuccess(res, campaigns);
});

router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const campaign = await prisma.campaign.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: {
      project: true,
      emailAccount: true,
      emailLogs: {
        include: { lead: { select: { id: true, name: true, email: true, company: true } } },
        orderBy: { sentAt: 'desc' },
      },
    },
  });
  if (!campaign) { sendError(res, 'Campaign not found', 404); return; }
  sendSuccess(res, campaign);
});

router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('subject').trim().notEmpty(),
    body('body').trim().notEmpty(),
    body('projectId').isUUID(),
    body('emailAccountId').isUUID(),
  ],
  validate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, subject, body: emailBody, projectId, emailAccountId, scheduledAt } = req.body;
    const campaign = await prisma.campaign.create({
      data: {
        name, subject, body: emailBody,
        projectId, emailAccountId,
        userId: req.userId!,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      },
    });
    sendSuccess(res, campaign, 'Campaign created', 201);
  }
);

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const campaign = await prisma.campaign.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!campaign) { sendError(res, 'Campaign not found', 404); return; }
  const updated = await prisma.campaign.update({
    where: { id: req.params.id },
    data: {
      name: req.body.name,
      subject: req.body.subject,
      body: req.body.body,
      status: req.body.status,
      scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : undefined,
    },
  });
  sendSuccess(res, updated);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const campaign = await prisma.campaign.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!campaign) { sendError(res, 'Campaign not found', 404); return; }
  await prisma.campaign.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 'Campaign deleted');
});

// Log an email send for a campaign+lead
router.post('/:id/log-email', async (req: AuthRequest, res: Response): Promise<void> => {
  const campaign = await prisma.campaign.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!campaign) { sendError(res, 'Campaign not found', 404); return; }

  const { leadId, subject } = req.body;
  const trackingId = uuidv4();

  const log = await prisma.emailLog.create({
    data: {
      trackingId,
      subject: subject || campaign.subject,
      status: EmailStatus.sent,
      leadId,
      campaignId: campaign.id,
      emailAccountId: campaign.emailAccountId,
      userId: req.userId!,
    },
  });

  const trackingPixelUrl = `${process.env.TRACKING_BASE_URL || 'http://localhost:5000/track'}/pixel/${trackingId}.gif`;
  sendSuccess(res, { log, trackingPixelUrl }, 'Email logged', 201);
});

// Manually update email status
router.patch('/:campaignId/logs/:logId/status', async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body as { status: EmailStatus };
  const log = await prisma.emailLog.findFirst({
    where: { id: req.params.logId, userId: req.userId },
  });
  if (!log) { sendError(res, 'Email log not found', 404); return; }

  const updated = await prisma.emailLog.update({
    where: { id: log.id },
    data: {
      status,
      repliedAt: status === EmailStatus.replied ? new Date() : log.repliedAt,
    },
  });
  sendSuccess(res, updated);
});

export default router;
