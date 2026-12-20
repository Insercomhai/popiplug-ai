import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const where = req.user ? { userId: req.user.id } : { userId: null };
    const data = await prisma.project.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 100
    });

    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    if (!title) {
      return res.status(400).json({ error: 'title_required', message: 'Informe o nome do projeto.' });
    }

    const project = await prisma.project.create({
      data: {
        title,
        type: req.body.type || 'general',
        prompt: req.body.prompt || null,
        outputUrl: req.body.outputUrl || null,
        status: req.body.status || 'draft',
        userId: req.user.id
      }
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) return res.status(404).json({ error: 'project_not_found' });
    if (project.userId && project.userId !== req.user?.id) return res.status(403).json({ error: 'forbidden' });

    res.json({ project });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'project_not_found' });
    if (existing.userId !== req.user.id) return res.status(403).json({ error: 'forbidden' });

    const project = await prisma.project.update({
      where: { id: existing.id },
      data: {
        title: req.body.title ?? existing.title,
        type: req.body.type ?? existing.type,
        status: req.body.status ?? existing.status,
        prompt: req.body.prompt ?? existing.prompt,
        outputUrl: req.body.outputUrl ?? existing.outputUrl
      }
    });

    res.json({ project });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'project_not_found' });
    if (existing.userId !== req.user.id) return res.status(403).json({ error: 'forbidden' });

    await prisma.project.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
