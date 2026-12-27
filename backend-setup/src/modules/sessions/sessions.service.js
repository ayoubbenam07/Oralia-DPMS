import prisma from '../../config/db.js';

export async function createSession(data, recordedById) {
  const {
    patientId,
    treatmentPlanId,
    workPerformed,
    progressNotes,
    postOpInstructions,
    nextSessionDateFixed,
  } = data;

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  if (treatmentPlanId) {
    const plan = await prisma.treatmentPlan.findUnique({
      where: { id: treatmentPlanId },
    });
    if (!plan) {
      const error = new Error('Treatment plan not found');
      error.statusCode = 404;
      throw error;
    }
  }

  // Create session
  const session = await prisma.clinicalSession.create({
    data: {
      patientId,
      treatmentPlanId: treatmentPlanId || null,
      workPerformed,
      progressNotes,
      postOpInstructions: postOpInstructions || null,
      nextSessionDateFixed: nextSessionDateFixed ? new Date(nextSessionDateFixed) : null,
      recordedById,
    },
    include: {
      patient: {
        select: {
          id: true,
          firstName: true,
          surname: true,
          telephone: true,
        },
      },
      recordedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
  });

  // C7: Flip isNewPatient to false once first treatment starts / first session recorded
  if (patient.isNewPatient) {
    await prisma.patient.update({
      where: { id: patientId },
      data: { isNewPatient: false },
    });
  }

  return session;
}

export async function getPatientSessions(patientId, requestingUser) {
  // If patient token, restrict to own profile
  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== patientId) {
    const error = new Error('Access denied. You can only view your own sessions.');
    error.statusCode = 403;
    throw error;
  }

  // C2: Strictly latest first (DESC)
  const sessions = await prisma.clinicalSession.findMany({
    where: { patientId },
    orderBy: { sessionDate: 'desc' },
    include: {
      treatmentPlan: {
        select: {
          id: true,
          workCategory: true,
          progressSummary: true,
        },
      },
      recordedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
      prescriptions: true,
      ...(requestingUser.tokenType === 'patient' || requestingUser.role === 'DENTIST' || requestingUser.role === 'RECEPTIONIST'
        ? { payments: { select: { id: true, amountPaidDA: true, paymentMethod: true, paymentDate: true, treatmentPlanId: true } } }
        : {}),
    },
  });

  return sessions;
}

