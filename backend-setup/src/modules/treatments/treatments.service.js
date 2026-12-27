import prisma from '../../config/db.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

/**
 * Derives paid and remaining balance for treatment plans directly from `v_treatment_plan_balance`
 * (payments minus approved reversals). Stored columns on TreatmentPlan are never treated as source of truth.
 */
export async function getDerivedBalancesForPatient(patientId, dbClient = prisma) {
  const rows = await dbClient.$queryRaw`
    SELECT "treatmentPlanId", "totalPriceDA", "grossPaidDA", "reversedDA", "totalPaidDA", "remainingBalanceDA"
    FROM "v_treatment_plan_balance"
    WHERE "patientId" = ${patientId} AND "isArchived" = false
  `;
  return new Map(rows.map((r) => [r.treatmentPlanId, r]));
}

export async function createTreatment(data, actor, ipAddress) {
  const patient = await prisma.patient.findFirst({ where: { id: data.patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  const treatment = await prisma.$transaction(async (tx) => {
    const created = await tx.treatmentPlan.create({
      data: {
        patientId: data.patientId,
        workCategory: data.workCategory,
        oralProposalNotes: data.oralProposalNotes ?? null,
        totalPriceDA: data.totalPriceDA,
        sessionsPlanned: data.sessionsPlanned ?? 1,
        sessionsDone: 0,
        ...(data.items && data.items.length > 0
          ? {
              items: {
                create: data.items.map((item, idx) => ({
                  clinicActId: item.clinicActId ?? null,
                  actName: item.actName,
                  toothFdi: item.toothFdi ?? null,
                  priceDa: item.priceDa,
                  status: item.status ?? 'PLANNED',
                  sortOrder: item.sortOrder ?? idx,
                })),
              },
            }
          : {}),
      },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });

    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'TREATMENT_PLAN_CREATED',
      objectType: 'TreatmentPlan',
      objectId: created.id,
      afterJson: { patientId: created.patientId, workCategory: created.workCategory, totalPriceDA: created.totalPriceDA },
      ipAddress,
    });
    return created;
  });

  const { totalPaidDA: _dp, remainingBalanceDA: _dr, ...rest } = treatment;
  return {
    ...rest,
    totalPaidDA: 0,
    remainingBalanceDA: treatment.totalPriceDA,
  };
}

export async function getPatientTreatments(patientId, requestingUser) {
  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== patientId) {
    throw httpError('Access denied. You can only view your own treatments.', 403);
  }
  if (requestingUser.tokenType === 'staff' && requestingUser.role === 'ASSISTANT') {
    throw httpError('Access denied for treatment plan details', 403);
  }

  const treatments = await prisma.treatmentPlan.findMany({
    where: { patientId, isArchived: false },
    orderBy: { startDate: 'desc' },
    select: {
      id: true,
      patientId: true,
      workCategory: true,
      oralProposalNotes: true,
      progressSummary: true,
      sessionsPlanned: true,
      sessionsDone: true,
      totalPriceDA: true,
      isCompleted: true,
      startDate: true,
      updatedAt: true,
      items: { orderBy: { sortOrder: 'asc' } },
    },
  });

  const includeBalances =
    requestingUser.tokenType === 'patient' ||
    requestingUser.role === 'DENTIST' ||
    requestingUser.role === 'RECEPTIONIST';

  if (!includeBalances) {
    return treatments;
  }

  const balanceMap = await getDerivedBalancesForPatient(patientId);
  return treatments.map((plan) => {
    const derived = balanceMap.get(plan.id);
    return {
      ...plan,
      totalPaidDA: derived ? Number(derived.totalPaidDA) : 0,
      remainingBalanceDA: derived ? Number(derived.remainingBalanceDA) : plan.totalPriceDA,
    };
  });
}

export async function updateTreatment(id, data, actor, ipAddress) {
  const existing = await prisma.treatmentPlan.findFirst({ where: { id, isArchived: false } });
  if (!existing) throw httpError('Treatment plan not found', 404);

  const updated = await prisma.$transaction(async (tx) => {
    const plan = await tx.treatmentPlan.update({
      where: { id },
      data,
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'TREATMENT_PLAN_UPDATED',
      objectType: 'TreatmentPlan',
      objectId: id,
      afterJson: data,
      ipAddress,
    });
    return plan;
  });

  const balanceMap = await getDerivedBalancesForPatient(updated.patientId);
  const derived = balanceMap.get(updated.id);
  const { totalPaidDA: _dp, remainingBalanceDA: _dr, ...rest } = updated;
  return {
    ...rest,
    totalPaidDA: derived ? Number(derived.totalPaidDA) : 0,
    remainingBalanceDA: derived ? Number(derived.remainingBalanceDA) : updated.totalPriceDA,
  };
}

export async function addTreatmentPlanItem(treatmentPlanId, data) {
  const plan = await prisma.treatmentPlan.findFirst({ where: { id: treatmentPlanId, isArchived: false } });
  if (!plan) throw httpError('Treatment plan not found', 404);

  return prisma.treatmentPlanItem.create({
    data: {
      treatmentPlanId,
      clinicActId: data.clinicActId ?? null,
      actName: data.actName,
      toothFdi: data.toothFdi ?? null,
      priceDa: data.priceDa,
      status: data.status ?? 'PLANNED',
      sortOrder: data.sortOrder ?? 0,
    },
  });
}

export async function updateTreatmentPlanItem(itemId, data) {
  const existing = await prisma.treatmentPlanItem.findUnique({ where: { id: itemId } });
  if (!existing) throw httpError('Treatment plan item not found', 404);

  return prisma.treatmentPlanItem.update({
    where: { id: itemId },
    data,
  });
}

export async function archiveTreatmentPlan(id, actor, ipAddress) {
  const existing = await prisma.treatmentPlan.findUnique({ where: { id } });
  if (!existing) throw httpError('Treatment plan not found', 404);
  if (existing.isArchived) throw httpError('Treatment plan already archived', 409);

  return prisma.$transaction(async (tx) => {
    const plan = await tx.treatmentPlan.update({
      where: { id },
      data: { isArchived: true, archivedAt: new Date(), archivedById: actor.id },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'TREATMENT_PLAN_ARCHIVED',
      objectType: 'TreatmentPlan',
      objectId: id,
      ipAddress,
    });
    return plan;
  });
}
