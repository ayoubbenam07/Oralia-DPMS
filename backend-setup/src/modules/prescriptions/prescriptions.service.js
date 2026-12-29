import prisma from '../../config/db.js';
import { sendPrescriptionNotification } from '../../utils/push.util.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

const PENICILLIN_KEYWORDS = ['amoxicilline', 'penicilline', 'pénicilline', 'augmentin', 'ampicilline'];
const NSAID_KEYWORDS = ['ibuprofene', 'ibuprofène', 'ketoprofene', 'kétoprofène', 'diclofenac', 'aspirine'];

function detectServerAllergyConflicts(allergies, items) {
  const conflicts = [];
  for (const item of items) {
    const medName = (item.medication || item.name || '').toLowerCase();
    const classTag = item.classTag || 'OTHER';
    for (const alg of allergies) {
      const algName = (alg.substance || '').toLowerCase();
      const matchesPenicillin =
        (alg.classTag === 'PENICILLIN' || algName.includes('pénicilline') || algName.includes('penicilline')) &&
        (classTag === 'PENICILLIN' || PENICILLIN_KEYWORDS.some((kw) => medName.includes(kw)));
      const matchesNsaid =
        (alg.classTag === 'NSAID' || algName.includes('ains') || algName.includes('ibuprof')) &&
        (classTag === 'NSAID' || NSAID_KEYWORDS.some((kw) => medName.includes(kw)));
      const directMatch = medName.includes(algName) || algName.includes(medName);

      if (matchesPenicillin || matchesNsaid || directMatch) {
        conflicts.push({
          allergyId: alg.id,
          allergySubstance: alg.substance,
          medication: item.medication || item.name,
          severity: alg.severity || 'HIGH',
          message: `Allergie à ${alg.substance} signalée (${alg.reaction || 'risque'}). Confirmation Dentiste requise.`,
        });
      }
    }
  }
  return conflicts;
}

export async function createPrescription(data, actor, ipAddress) {
  const {
    patientId,
    clinicalSessionId,
    medicationsJson,
    items,
    careInstructions,
    dentistConfirmedAllergyOverride,
    notes,
  } = data;

  const patient = await prisma.patient.findFirst({
    where: { id: patientId, isArchived: false },
    include: { allergies: true },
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

  const normalizedItems = items || medicationsJson || [];
  const conflicts = detectServerAllergyConflicts(patient.allergies || [], normalizedItems);

  if (conflicts.length > 0) {
    if (!dentistConfirmedAllergyOverride || actor?.role !== 'DENTIST') {
      throw httpError(
        `Alerte allergie : ${conflicts.map((c) => c.allergySubstance).join(', ')}. Confirmation du Dentiste requise.`,
        409
      );
    }
  }

  const prescription = await prisma.$transaction(async (tx) => {
    const created = await tx.prescription.create({
      data: {
        patientId,
        clinicalSessionId: clinicalSessionId || null,
        prescriber: actor?.fullName || 'Dr. Amine Benali',
        medicationsJson: normalizedItems,
        careInstructions: careInstructions || notes || null,
        allergyConflictsJson: conflicts,
        dentistConfirmedOverride: Boolean(dentistConfirmedAllergyOverride),
        confirmedBy: dentistConfirmedAllergyOverride ? actor?.fullName : null,
        confirmedAt: dentistConfirmedAllergyOverride ? new Date() : null,
        status: 'READY',
        notes: notes || null,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            surname: true,
            dossierId: true,
            fcmPushToken: true,
          },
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

export async function listPrescriptions(patientId) {
  return prisma.prescription.findMany({
    where: patientId ? { patientId } : undefined,
    orderBy: { issuedDate: 'desc' },
    include: {
      patient: {
        select: { id: true, firstName: true, surname: true, dossierId: true },
      },
    },
  });
}

export async function markPrescriptionPrinted(id) {
  return prisma.prescription.update({
    where: { id },
    data: { status: 'PRINTED' },
    include: {
      patient: {
        select: { id: true, firstName: true, surname: true, dossierId: true },
      },
    },
  });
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
