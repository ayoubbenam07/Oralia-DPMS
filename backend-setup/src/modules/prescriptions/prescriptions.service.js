import prisma from '../../config/db.js';
import { sendPrescriptionNotification } from '../../utils/push.util.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

export async function createPrescription(data, actor, ipAddress) {
  const { patientId, clinicalSessionId, medicationsJson, careInstructions } = data;

  const patient = await prisma.patient.findFirst({
    where: { id: patientId, isArchived: false },
  });
  if (!patient) throw httpError('Patient not found', 404);

  if (clinicalSessionId) {
    const session = await prisma.clinicalSession.findFirst({
      where: { id: clinicalSessionId, isArchived: false },
    });
    if (!session) throw httpError('Clinical session not found', 404);
    if (session.patientId !== patientId) {
      throw httpError('Clinical session does not belong to specified patient', 400);
    }
  }

  const prescription = await prisma.$transaction(async (tx) => {
    const created = await tx.prescription.create({
      data: {
        patientId,
        clinicalSessionId: clinicalSessionId || null,
        medicationsJson,
        careInstructions: careInstructions || null,
      },
      include: {
        patient: {
          select: { id: true, firstName: true, surname: true, fcmPushToken: true },
        },
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'PRESCRIPTION_CREATED',
      objectType: 'Prescription',
      objectId: created.id,
      afterJson: { patientId, clinicalSessionId },
      ipAddress,
    });
    return created;
  });

  if (patient.fcmPushToken) {
    sendPrescriptionNotification(
      patient.fcmPushToken,
      `${patient.firstName} ${patient.surname}`
    ).catch((err) => console.error('Error sending prescription push:', err.message));
  }

  return prescription;
}

export async function getMyPrescriptions(patientId) {
  return prisma.prescription.findMany({
    where: { patientId, isArchived: false },
    orderBy: { issuedDate: 'desc' },
    include: {
      clinicalSession: {
        select: { id: true, sessionDate: true, workPerformed: true },
      },
    },
  });
}
