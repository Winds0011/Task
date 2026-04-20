import { Router, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { EmailStatus } from '@prisma/client';
import { logger } from '../utils/logger';

const router = Router();

// 1x1 transparent GIF — serves as the tracking pixel
const TRACKING_PIXEL = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

/**
 * GET /track/pixel/:trackingId.gif
 * Called silently by email clients when the email is opened.
 */
router.get('/pixel/:trackingId.gif', async (req: Request, res: Response): Promise<void> => {
  const { trackingId } = req.params;

  res.setHeader('Content-Type', 'image/gif');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.send(TRACKING_PIXEL);

  // Fire-and-forget update — do not await so response is instant
  (async () => {
    try {
      const log = await prisma.emailLog.findUnique({ where: { trackingId } });
      if (!log) return;

      await prisma.emailLog.update({
        where: { trackingId },
        data: {
          openCount: { increment: 1 },
          openedAt: log.openedAt ?? new Date(),
          status: log.status === EmailStatus.sent ? EmailStatus.opened : log.status,
        },
      });
    } catch (err) {
      logger.error(`Tracking pixel update failed for ${trackingId}: ${err}`);
    }
  })();
});

/**
 * POST /track/reply-webhook
 * Called by GMass / your email provider webhook when a reply arrives.
 * Payload: { trackingId, email }
 */
router.post('/reply-webhook', async (req: Request, res: Response): Promise<void> => {
  const { trackingId } = req.body;
  res.sendStatus(200);

  (async () => {
    try {
      if (!trackingId) return;
      const log = await prisma.emailLog.findUnique({ where: { trackingId } });
      if (!log) return;
      await prisma.emailLog.update({
        where: { trackingId },
        data: {
          status: EmailStatus.replied,
          repliedAt: log.repliedAt ?? new Date(),
        },
      });
    } catch (err) {
      logger.error(`Reply webhook update failed: ${err}`);
    }
  })();
});

/**
 * GET /track/stats/:trackingId
 * Returns open/reply status for a specific email.
 */
router.get('/stats/:trackingId', async (req: Request, res: Response): Promise<void> => {
  const log = await prisma.emailLog.findUnique({
    where: { trackingId: req.params.trackingId },
    select: { status: true, openCount: true, openedAt: true, repliedAt: true, sentAt: true },
  });
  if (!log) { res.status(404).json({ error: 'Not found' }); return; }
  res.json(log);
});

export default router;
