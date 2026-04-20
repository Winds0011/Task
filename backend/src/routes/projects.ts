import { Router, Response } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { sendSuccess, sendError } from '../utils/apiResponse';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const projects = await prisma.project.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { leads: true, campaigns: true } },
    },
  });
  sendSuccess(res, projects);
});

router.post(
  '/',
  [body('name').trim().notEmpty(), body('color').optional().isHexColor()],
  validate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { name, description, color } = req.body;
    const project = await prisma.project.create({
      data: { name, description, color: color || '#6366f1', userId: req.userId! },
    });
    sendSuccess(res, project, 'Project created', 201);
  }
);

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await prisma.project.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!p) { sendError(res, 'Project not found', 404); return; }
  const updated = await prisma.project.update({
    where: { id: req.params.id },
    data: { name: req.body.name, description: req.body.description, color: req.body.color },
  });
  sendSuccess(res, updated);
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await prisma.project.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!p) { sendError(res, 'Project not found', 404); return; }
  await prisma.project.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 'Project deleted');
});

// Add/remove leads from project
router.post('/:id/leads', async (req: AuthRequest, res: Response): Promise<void> => {
  const p = await prisma.project.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!p) { sendError(res, 'Project not found', 404); return; }
  const { leadIds } = req.body as { leadIds: string[] };
  await prisma.projectLead.createMany({
    data: leadIds.map((lid) => ({ projectId: p.id, leadId: lid })),
    skipDuplicates: true,
  });
  sendSuccess(res, null, 'Leads added to project');
});

router.delete('/:id/leads/:leadId', async (req: AuthRequest, res: Response): Promise<void> => {
  await prisma.projectLead.deleteMany({
    where: { projectId: req.params.id, leadId: req.params.leadId },
  });
  sendSuccess(res, null, 'Lead removed from project');
});

export default router;
