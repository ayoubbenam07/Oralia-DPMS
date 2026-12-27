import prisma from '../../config/db.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

export async function createSession(data, actor, ipAddress) {
  const {
    patientId,
    treatmentPlanId,
    workPerformed,
    toothFdi,
    progressNotes,
    postOpInstructions,
    nextSessionDateFixed,
  } = data;

  const patient = await prisma.patient.findFirst({
    where: { id: patientId, isArchived: false },
  });
  if (!patient) throw httpError('Patient not found', 404);

  if (treatmentPlanId) {
    const plan = await prisma.treatmentPlan.findFirst({
      where: { id: treatmentPlanId, isArchived: false },
    });
    if (!plan) throw httpError('Treatment plan not found', 404);
    if (plan.patientId !== patientId) {
      throw httpError('Treatment plan does not belong to specified patient', 400);
    }
  }

  return prisma.$transaction(async (tx) => {
    const session = await tx.clinicalSession.create({
      data: {
        patientId,
        treatmentPlanId: treatmentPlanId || null,
        workPerformed,
        toothFdi: toothFdi ?? null,
        progressNotes,
        postOpInstructions: postOpInstructions || null,
        nextSessionDateFixed: nextSessionDateFixed ? new Date(nextSessionDateFixed) : null,
        recordedById: actor.id,
      },
      include: {
        patient: {
          select: { id: true, fileNumber: true, firstName: true, surname: true, telephone: true },
        },
        recordedBy: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    if (treatmentPlanId) {
      await tx.treatmentPlan.update({
        where: { id: treatmentPlanId },
        data: { sessionsDone: { increment: 1 } },
      });
    }

    if (patient.isNewPatient) {
      await tx.patient.update({
        where: { id: patientId },
        data: { isNewPatient: false },
      });
    }

    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'CLINICAL_SESSION_CREATED',
      objectType: 'ClinicalSession',
      objectId: session.id,
      afterJson: { patientId, treatmentPlanId, workPerformed, toothFdi },
      ipAddress,
    });

    return session;
  });
}

export async function getPatientSessions(patientId, requestingUser) {
  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== patientId) {
    throw httpError('Access denied. You can only view your own sessions.', 403);
  }
  if (requestingUser.tokenType === 'staff' && requestingUser.role === 'RECEPTIONIST') {
    throw httpError('Clinical session notes are restricted to clinical staff', 403);
  }

  return prisma.clinicalSession.findMany({
    where: { patientId, isArchived: false },
    orderBy: { sessionDate: 'desc' },
    include: {
      treatmentPlan: {
        select: { id: true, workCategory: true, progressSummary: true },
      },
      recordedBy: {
        select: { id: true, fullName: true, role: true },
      },
      prescriptions: { where: { isArchived: false } },
      ...(requestingUser.tokenType === 'patient' || requestingUser.role === 'DENTIST'
        ? {
            payments: {
              select: { id: true, amountPaidDA: true, paymentMethod: true, paymentDate: true, treatmentPlanId: true },
            },
          }
        : {}),
    },
  });
}

export async function archiveSession(sessionId, actor, ipAddress) {
  const existing = await prisma.clinicalSession.findUnique({ where: { id: sessionId } });
  if (!existing) throw httpError('Clinical session not found', 404);
  if (existing.isArchived) throw httpError('Clinical session already archived', 409);

  return prisma.$transaction(async (tx) => {
    const archived = await tx.clinicalSession.update({
      where: { id: sessionId },
      data: { isArchived: true, archivedAt: new Date(), archivedById: actor.id },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'CLINICAL_SESSION_ARCHIVED',
      objectType: 'ClinicalSession',
      objectId: sessionId,
      ipAddress,
    });
    return archived;
  });
}
