import prisma from '../../config/db.js';

/**
 * Search patients with optional filters and pagination.
 */
export async function searchPatients({ search, isNewPatient, hasRiskAlert, page, limit }) {
  const where = {};

  // Case-insensitive search across surname, firstName, or telephone
  if (search) {
    where.OR = [
      { surname: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { telephone: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (isNewPatient !== undefined) {
    where.isNewPatient = isNewPatient;
  }

  if (hasRiskAlert !== undefined) {
    where.hasRiskAlert = hasRiskAlert;
  }

  const skip = (page - 1) * limit;

  const [patients, total] = await Promise.all([
    prisma.patient.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.patient.count({ where }),
  ]);

  return {
    patients,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Create a new patient record.
 */
export async function createPatient(data) {
  const patient = await prisma.patient.create({ data });
  return patient;
}

/**
 * Fetch a patient's full profile with related data.
 * Throws 404 if the patient is not found.
 */
export async function getPatientById(id, requestingUser) {
  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      medicalAlert: true,
      treatmentPlans: {
        orderBy: [{ isCompleted: 'asc' }, { startDate: 'desc' }],
      },
      clinicalSessions: {
        orderBy: { sessionDate: 'desc' },
      },
      appointments: {
        orderBy: { appointmentDate: 'asc' },
      },
    },
  });

  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  if (requestingUser.role === 'ASSISTANT') {
    patient.treatmentPlans = patient.treatmentPlans.map(({ totalPriceDA, totalPaidDA, remainingBalanceDA, ...plan }) => plan);
  } else if (requestingUser.role === 'INFORMATICIENNE') {
    patient.treatmentPlans = patient.treatmentPlans.map(({ totalPaidDA, remainingBalanceDA, ...plan }) => plan);
  }

  return patient;
}

/**
 * Upsert a medical alert for a patient.
 * Also updates the patient's hasRiskAlert flag if any condition is true.
 */
export async function upsertMedicalAlert(patientId, data, enteredById) {
  // Check if patient exists
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  const medicalAlert = await prisma.medicalAlert.upsert({
    where: { patientId },
    create: {
      patientId,
      enteredById,
      ...data,
    },
    update: {
      ...data,
      enteredById,
    },
  });

  // Determine if any risk condition is active
  const hasRisk =
    medicalAlert.hasHeartProblem ||
    medicalAlert.hasDiabetes ||
    medicalAlert.hasHighBloodPressure ||
    medicalAlert.isTreatmentSuspended;

  await prisma.patient.update({
    where: { id: patientId },
    data: { hasRiskAlert: hasRisk },
  });

  return medicalAlert;
}
