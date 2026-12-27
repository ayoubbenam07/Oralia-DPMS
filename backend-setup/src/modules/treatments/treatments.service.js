import prisma from '../../config/db.js';

/**
 * Create a new treatment plan for a patient.
 * Sets remainingBalanceDA = totalPriceDA and totalPaidDA = 0.
 * Throws 404 if the patient does not exist.
 */
export async function createTreatment(data) {
  const patient = await prisma.patient.findUnique({ where: { id: data.patientId } });
  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  const treatment = await prisma.treatmentPlan.create({
    data: {
      patientId: data.patientId,
      workCategory: data.workCategory,
      oralProposalNotes: data.oralProposalNotes ?? null,
      totalPriceDA: data.totalPriceDA,
      totalPaidDA: 0,
      remainingBalanceDA: data.totalPriceDA,
    },
  });

  return treatment;
}

/**
 * Get all treatment plans for a patient, ordered by startDate DESC.
 * If the requesting user is a patient, they can only view their own treatments.
 */
export async function getPatientTreatments(patientId, requestingUser) {
  // If requesting user is a patient, verify they can only see their own treatments
  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== patientId) {
    const error = new Error('Access denied. You can only view your own treatments.');
    error.statusCode = 403;
    throw error;
  }
  if (requestingUser.tokenType === 'staff' && requestingUser.role === 'ASSISTANT') {
    const error = new Error('Access denied for treatment plan details'); error.statusCode = 403; throw error;
  }

  const treatments = await prisma.treatmentPlan.findMany({
    where: { patientId },
    orderBy: { startDate: 'desc' },
    select: {
      id: true,
      patientId: true,
      workCategory: true,
      oralProposalNotes: true,
      progressSummary: true,
      totalPriceDA: true,
      ...(requestingUser.tokenType === 'patient' || requestingUser.role === 'DENTIST' || requestingUser.role === 'RECEPTIONIST'
        ? { totalPaidDA: true, remainingBalanceDA: true } : {}),
      isCompleted: true,
      startDate: true,
      updatedAt: true,
    },
  });

  return treatments;
}

/**
 * Update a treatment plan by ID.
 * If isCompleted is set to true, marks the plan as complete.
 * Throws 404 if the treatment plan is not found.
 */
export async function updateTreatment(id, data) {
  const existing = await prisma.treatmentPlan.findUnique({ where: { id } });
  if (!existing) {
    const error = new Error('Treatment plan not found');
    error.statusCode = 404;
    throw error;
  }

  const treatment = await prisma.treatmentPlan.update({
    where: { id },
    data,
  });

  return treatment;
}
