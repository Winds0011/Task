import { Router, Response } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { EmailProvider } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const accounts = await prisma.emailAccount.findMany({
    where: { userId: req.userId },
    include: { _count: { select: { emailLogs: true } } },
    orderBy: { createdAt: 'desc' },
  });
  sendSuccess(res, accounts);
});

router.post(
  '/',
  [
    body('emailAddress').isEmail().normalizeEmail(),
    body('provider').optional().isIn(Object.values(EmailProvider)),
    body('displayName').optional().trim(),
    body('dailyLimit').optional().isInt({ min: 1, max: 2000 }),
  ],
  validate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { emailAddress, provider, displayName, dailyLimit } = req.body;
    const account = await prisma.emailAccount.create({
      data: {
        emailAddress,
        provider: provider || EmailProvider.gmail,
        displayName,
        dailyLimit: dailyLimit || 500,
        userId: req.userId!,
      },
    });
    sendSuccess(res, account, 'Email account added', 201);
  }
);

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const acc = await prisma.emailAccount.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!acc) { sendError(res, 'Account not found', 404); return; }
  const updated = await prisma.emailAccount.update({
    where: { id: req.params.id },
    data: {
      displayName: req.body.displayName,
      dailyLimit: req.body.dailyLimit,
      isActive: req.body.isActive,
    },
  });
  sendSuccess(res, updated);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const acc = await prisma.emailAccount.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!acc) { sendError(res, 'Account not found', 404); return; }
  await prisma.emailAccount.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 'Account deleted');
});

export default router;
