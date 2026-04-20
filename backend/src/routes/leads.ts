import { Router, Response } from 'express';
import { body, query } from 'express-validator';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { sendSuccess, sendError, sendPaginated } from '../utils/apiResponse';
import { LeadTag, EmailValidity } from '@prisma/client';

const router = Router();
router.use(authenticate);

// GET /leads
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(String(req.query.page || '1'));
  const limit = parseInt(String(req.query.limit || '20'));
  const search = String(req.query.search || '');
  const tag = req.query.tag as LeadTag | undefined;
  const projectId = req.query.projectId as string | undefined;

  const where: Record<string, unknown> = { userId: req.userId };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { company: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (tag) where.tag = tag;
  if (projectId) {
    where.projects = { some: { projectId } };
  }

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { emailLogs: true } },
        projects: { include: { project: { select: { id: true, name: true, color: true } } } },
      },
    }),
    prisma.lead.count({ where }),
  ]);

  sendPaginated(res, leads, total, page, limit);
});

// GET /leads/:id
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const lead = await prisma.lead.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: {
      emailLogs: {
        orderBy: { sentAt: 'desc' },
        include: { emailAccount: { select: { emailAddress: true, displayName: true } } },
      },
      projects: { include: { project: { select: { id: true, name: true, color: true } } } },
    },
  });
  if (!lead) { sendError(res, 'Lead not found', 404); return; }
  sendSuccess(res, lead);
});

// POST /leads
router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('tag').optional().isIn(Object.values(LeadTag)),
  ],
  validate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, company, email, phone, notes, tag, projectIds } = req.body;
    const lead = await prisma.lead.create({
      data: {
        name, company, email, phone, notes,
        tag: tag || LeadTag.cold,
        userId: req.userId!,
        ...(projectIds?.length && {
          projects: { create: projectIds.map((pid: string) => ({ projectId: pid })) },
        }),
      },
    });
    sendSuccess(res, lead, 'Lead created', 201);
  }
);

// PUT /leads/:id
router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const lead = await prisma.lead.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!lead) { sendError(res, 'Lead not found', 404); return; }
  const updated = await prisma.lead.update({
    where: { id: req.params.id },
    data: {
      name: req.body.name,
      company: req.body.company,
      email: req.body.email,
      phone: req.body.phone,
      notes: req.body.notes,
      tag: req.body.tag,
      emailValidity: req.body.emailValidity,
    },
  });
  sendSuccess(res, updated);
});

// DELETE /leads/:id
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const lead = await prisma.lead.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!lead) { sendError(res, 'Lead not found', 404); return; }
  await prisma.lead.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 'Lead deleted');
});

// POST /leads/bulk-import
router.post('/bulk-import', async (req: AuthRequest, res: Response): Promise<void> => {
  const { leads, projectId } = req.body as {
    leads: { name: string; email: string; company?: string; phone?: string }[];
    projectId?: string;
  };
  const created = await prisma.$transaction(
    leads.map((l) =>
      prisma.lead.create({
        data: {
          ...l,
          userId: req.userId!,
          ...(projectId && { projects: { create: [{ projectId }] } }),
        },
      })
    )
  );
  sendSuccess(res, { count: created.length }, `${created.length} leads imported`, 201);
});

// POST /leads/:id/verify-email  (GMass integration)
router.post('/:id/verify-email', async (req: AuthRequest, res: Response): Promise<void> => {
  const lead = await prisma.lead.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!lead) { sendError(res, 'Lead not found', 404); return; }

  const apiKey = process.env.GMASS_API_KEY;
  if (!apiKey) { sendError(res, 'GMass API key not configured', 503); return; }

  try {
    const axios = (await import('axios')).default;
    const gmassRes = await axios.get(`https://verify.gmass.co/verify?email=${encodeURIComponent(lead.email)}&key=${apiKey}`);
    const result = gmassRes.data;

    let validity: EmailValidity = EmailValidity.unknown;
    if (result.Status === 'valid') validity = EmailValidity.valid;
    else if (result.Status === 'invalid') validity = EmailValidity.invalid;
    else if (result.Status === 'risky') validity = EmailValidity.risky;

    const updated = await prisma.lead.update({
      where: { id: lead.id },
      data: { emailValidity: validity },
    });
    sendSuccess(res, { validity, raw: result, lead: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    sendError(res, `GMass verification failed: ${message}`, 502);
  }
});

export default router;
