import prisma from '../../config/db.js';
import { sendPrescriptionNotification } from '../../utils/push.util.js';

export async function createPrescription(data) {
  const { patientId, clinicalSessionId, medicationsJson, careInstructions } = data;

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  if (clinicalSessionId) {
    const session = await prisma.clinicalSession.findUnique({
      where: { id: clinicalSessionId },
    });
    if (!session) {
      const error = new Error('Clinical session not found');
      error.statusCode = 404;
      throw error;
    }
  }

  const prescription = await prisma.prescription.create({
    data: {
      patientId,
      clinicalSessionId: clinicalSessionId || null,
      medicationsJson,
      careInstructions: careInstructions || null,
    },
    include: {
      patient: {
        select: {
          id: true,
          firstName: true,
          surname: true,
          fcmPushToken: true,
        },
      },
    },
  });

  // Push notification to patient's Oralia app if token exists
  if (patient.fcmPushToken) {
    sendPrescriptionNotification(
      patient.fcmPushToken,
      `${patient.firstName} ${patient.surname}`
    ).catch((err) => console.error('Error sending prescription push:', err.message));
  }

  return prescription;
}

export async function getMyPrescriptions(patientId) {
  const prescriptions = await prisma.prescription.findMany({
    where: { patientId },
    orderBy: { issuedDate: 'desc' },
    include: {
      clinicalSession: {
        select: {
          id: true,
          sessionDate: true,
          workPerformed: true,
        },
      },
    },
  });

  return prescriptions;
}

