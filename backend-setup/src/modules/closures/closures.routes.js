import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/db.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/rbac.middleware.js';
import { validate, uuidParam } from '../../middlewares/validate.middleware.js';

const createClosureSchema = z
  .object({
    closureType: z.enum(['WEEKLY_RULE', 'ONE_OFF_LEAVE', 'PUBLIC_HOLIDAY']),
    dayOfWeek: z.number().int().min(0).max(6).optional().nullable(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    reason: z.string().trim().min(1).max(240),
    isActive: z.boolean().default(true),
  })
  .refine(
    (d) =>
      d.closureType === 'WEEKLY_RULE'
        ? d.dayOfWeek !== null && d.dayOfWeek !== undefined
        : Boolean(d.startDate && d.endDate && d.startDate <= d.endDate),
    { message: 'WEEKLY_RULE requires dayOfWeek; date-range closures require valid startDate <= endDate' }
  );

const updateClosureSchema = z.object({
  reason: z.string().trim().min(1).max(240).optional(),
  isActive: z.boolean().optional(),
});

const router = Router();

router.get('/', async (req, res) => {
  try {
    const closures = await prisma.clinicClosure.findMany({
      where: { isActive: true },
      orderBy: [{ closureType: 'asc' }, { startDate: 'asc' }, { dayOfWeek: 'asc' }],
    });
    return res.status(200).json(closures);
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post(
  '/',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  validate(createClosureSchema),
  async (req, res) => {
    try {
      const { closureType, dayOfWeek, startDate, endDate, reason, isActive } = req.body;
      const closure = await prisma.$transaction(async (tx) => {
        const row = await tx.clinicClosure.create({
          data: {
            closureType,
            dayOfWeek: closureType === 'WEEKLY_RULE' ? dayOfWeek : null,
            startDate: closureType !== 'WEEKLY_RULE' ? new Date(`${startDate}T00:00:00.000Z`) : null,
            endDate: closureType !== 'WEEKLY_RULE' ? new Date(`${endDate}T00:00:00.000Z`) : null,
            reason,
            isActive,
            createdById: req.user.id,
          },
        });
        await writeAuditLog(tx, {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'CLINIC_CLOSURE_CREATED',
          objectType: 'ClinicClosure',
          objectId: row.id,
          afterJson: row,
          ipAddress: req.ip,
        });
        return row;
      });
      return res.status(201).json(closure);
    } catch {
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  requireRole('DENTIST', 'INFORMATICIENNE'),
  uuidParam('id'),
  validate(updateClosureSchema),
  async (req, res) => {
    try {
      const existing = await prisma.clinicClosure.findUnique({ where: { id: req.params.id } });
      if (!existing) return res.status(404).json({ error: 'Closure rule not found' });
      const updated = await prisma.clinicClosure.update({
        where: { id: req.params.id },
        data: req.body,
      });
      return res.status(200).json(updated);
    } catch {
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
