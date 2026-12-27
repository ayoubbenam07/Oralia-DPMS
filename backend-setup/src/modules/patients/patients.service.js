import prisma from '../../config/db.js';
import { withDbRole, writeAuditLog } from '../../config/dbContext.js';
import { normalizePhone, httpError } from '../../utils/dental.util.js';

/**
 * Search active (non-archived) patients with optional filters and pagination.
 */
export async function searchPatients({ search, isNewPatient, hasRiskAlert, includeArchived, page, limit }, requestingUser) {
  const where = {};

  if (!(includeArchived && requestingUser?.role === 'DENTIST')) {
    where.isArchived = false;
  }

  if (search) {
    where.OR = [
      { surname: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { telephone: { contains: search, mode: 'insensitive' } },
      { fileNumber: { contains: search, mode: 'insensitive' } },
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
      select: {
        id: true,
        fileNumber: true,
        surname: true,
        firstName: true,
        telephone: true,
        phoneShared: true,
        dateOfBirth: true,
        sex: true,
        commune: true,
        noSmartphone: true,
        isNewPatient: true,
        hasRiskAlert: true,
        isArchived: true,
        createdAt: true,
      },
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
 * Detect potential duplicate patients by normalized phone OR (surname + firstName + dateOfBirth).
 */
export async function findDuplicateCandidates({ telephone, surname, firstName, dateOfBirth } = {}) {
  const hasSpecificCriteria = Boolean(telephone || (surname && firstName && dateOfBirth));

  if (hasSpecificCriteria) {
    const orClauses = [];
    if (telephone) {
      const norm = normalizePhone(telephone);
      if (norm) orClauses.push({ normalizedPhone: norm });
    }
    if (surname && firstName && dateOfBirth) {
      orClauses.push({
        surname: { equals: surname.trim(), mode: 'insensitive' },
        firstName: { equals: firstName.trim(), mode: 'insensitive' },
        dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`),
      });
    }

    if (orClauses.length === 0) return { candidates: [] };

    const candidates = await prisma.patient.findMany({
      where: { isArchived: false, OR: orClauses },
      select: {
        id: true,
        fileNumber: true,
        surname: true,
        firstName: true,
        telephone: true,
        normalizedPhone: true,
        phoneShared: true,
        dateOfBirth: true,
      },
    });
    return { candidates };
  }

  // Clinic-wide duplicate audit: shared normalized phones or same (surname, firstName, dateOfBirth)
  const phoneGroups = await prisma.$queryRaw`
    SELECT "normalized_phone" AS "normalizedPhone",
           jsonb_agg(jsonb_build_object(
             'id', "id",
             'fileNumber', "file_number",
             'surname', "surname",
             'firstName', "firstName",
             'telephone', "telephone",
             'phoneShared', "phone_shared",
             'dateOfBirth', "date_of_birth"
           ) ORDER BY "createdAt" ASC) AS "patients"
    FROM "Patient"
    WHERE "is_archived" = false AND "normalized_phone" IS NOT NULL AND "normalized_phone" <> ''
    GROUP BY "normalized_phone"
    HAVING COUNT(*) > 1
  `;

  const identityGroups = await prisma.$queryRaw`
    SELECT lower("surname") AS "surname", lower("firstName") AS "firstName", "date_of_birth" AS "dateOfBirth",
           jsonb_agg(jsonb_build_object(
             'id', "id",
             'fileNumber', "file_number",
             'surname', "surname",
             'firstName', "firstName",
             'telephone', "telephone",
             'dateOfBirth', "date_of_birth"
           ) ORDER BY "createdAt" ASC) AS "patients"
    FROM "Patient"
    WHERE "is_archived" = false AND "date_of_birth" IS NOT NULL
    GROUP BY lower("surname"), lower("firstName"), "date_of_birth"
    HAVING COUNT(*) > 1
  `;

  return { phoneGroups, identityGroups };
}

/**
 * Create a new patient record (mass-assignment protected; returns duplicate warnings if applicable).
 */
export async function createPatient(data, actor, ipAddress) {
  const normalized = normalizePhone(data.telephone);
  const { candidates } = await findDuplicateCandidates({
    telephone: data.telephone,
    surname: data.surname,
    firstName: data.firstName,
    dateOfBirth: data.dateOfBirth ? data.dateOfBirth.toISOString().slice(0, 10) : undefined,
  });

  const patient = await prisma.$transaction(async (tx) => {
    const created = await tx.patient.create({
      data: {
        surname: data.surname,
        firstName: data.firstName,
        telephone: data.telephone,
        normalizedPhone: normalized,
        phoneShared: data.phoneShared ?? false,
        dateOfBirth: data.dateOfBirth ?? null,
        sex: data.sex ?? null,
        address: data.address ?? null,
        commune: data.commune ?? null,
        emergencyContactName: data.emergencyContactName ?? null,
        emergencyContactPhone: data.emergencyContactPhone ?? null,
        noSmartphone: data.noSmartphone ?? false,
        isNewPatient: data.isNewPatient ?? true,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'PATIENT_CREATED',
      objectType: 'Patient',
      objectId: created.id,
      afterJson: { fileNumber: created.fileNumber, surname: created.surname, firstName: created.firstName },
      ipAddress,
    });
    return created;
  });

  return { ...patient, duplicateCandidates: candidates };
}

/**
 * Update patient demographics safely.
 */
export async function updatePatient(id, data, actor, ipAddress) {
  const existing = await prisma.patient.findUnique({ where: { id } });
  if (!existing || existing.isArchived) throw httpError('Patient not found', 404);

  const updateData = {};
  if (data.surname !== undefined) updateData.surname = data.surname;
  if (data.firstName !== undefined) updateData.firstName = data.firstName;
  if (data.telephone !== undefined) {
    updateData.telephone = data.telephone;
    updateData.normalizedPhone = normalizePhone(data.telephone);
  }
  if (data.phoneShared !== undefined) updateData.phoneShared = data.phoneShared;
  if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth;
  if (data.sex !== undefined) updateData.sex = data.sex;
  if (data.address !== undefined) updateData.address = data.address;
  if (data.commune !== undefined) updateData.commune = data.commune;
  if (data.emergencyContactName !== undefined) updateData.emergencyContactName = data.emergencyContactName;
  if (data.emergencyContactPhone !== undefined) updateData.emergencyContactPhone = data.emergencyContactPhone;
  if (data.noSmartphone !== undefined) updateData.noSmartphone = data.noSmartphone;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.patient.update({ where: { id }, data: updateData });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'PATIENT_UPDATED',
      objectType: 'Patient',
      objectId: id,
      beforeJson: { surname: existing.surname, firstName: existing.firstName, telephone: existing.telephone },
      afterJson: updateData,
      ipAddress,
    });
    return updated;
  });
}

/**
 * Soft-archive a patient (no hard-delete allowed).
 */
export async function archivePatient(id, actor, ipAddress) {
  const existing = await prisma.patient.findUnique({ where: { id } });
  if (!existing) throw httpError('Patient not found', 404);
  if (existing.isArchived) throw httpError('Patient is already archived', 409);

  return prisma.$transaction(async (tx) => {
    const archived = await tx.patient.update({
      where: { id },
      data: {
        isArchived: true,
        archivedAt: new Date(),
        archivedById: actor.id,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'PATIENT_ARCHIVED',
      objectType: 'Patient',
      objectId: id,
      ipAddress,
    });
    return archived;
  });
}

/**
 * Fetch a patient's profile scoped by role via DB-enforced SET LOCAL ROLE and derived balance view.
 */
export async function getPatientById(id, requestingUser) {
  return withDbRole(
    requestingUser.role,
    async (tx) => {
      const canSeeClinical = ['DENTIST', 'INFORMATICIENNE', 'ASSISTANT'].includes(requestingUser.role);
      const canSeePrices = ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST'].includes(requestingUser.role);
      const canSeeBalances = ['DENTIST', 'RECEPTIONIST'].includes(requestingUser.role);

      const patient = await tx.patient.findFirst({
        where: { id, isArchived: false },
        include: {
          ...(canSeeClinical ? { medicalAlert: true } : {}),
          ...(canSeeClinical
            ? {
                clinicalSessions: {
                  where: { isArchived: false },
                  orderBy: { sessionDate: 'desc' },
                },
              }
            : {}),
          appointments: {
            where: { isArchived: false },
            orderBy: { appointmentDate: 'asc' },
          },
          treatmentPlans: {
            where: { isArchived: false },
            orderBy: [{ isCompleted: 'asc' }, { startDate: 'desc' }],
            include: { items: { orderBy: { sortOrder: 'asc' } } },
          },
        },
      });

      if (!patient) {
        throw httpError('Patient not found', 404);
      }

      let balanceByPlan = new Map();
      if (canSeeBalances) {
        const balanceRows = await tx.$queryRaw`
          SELECT "treatmentPlanId", "totalPriceDA", "totalPaidDA", "remainingBalanceDA"
          FROM "v_patient_balance_lookup"
          WHERE "patientId" = ${id} AND "isArchived" = false
        `;
        balanceByPlan = new Map(balanceRows.map((row) => [row.treatmentPlanId, row]));
      }

      patient.treatmentPlans = patient.treatmentPlans.map((plan) => {
        const { totalPaidDA: _deprecatedPaid, remainingBalanceDA: _deprecatedRem, ...rest } = plan;
        if (!canSeePrices) {
          const { totalPriceDA: _price, items, ...noPrice } = rest;
          return {
            ...noPrice,
            items: items?.map(({ priceDa: _itemPrice, ...itemRest }) => itemRest) || [],
          };
        }
        if (!canSeeBalances) {
          return rest;
        }
        const derived = balanceByPlan.get(plan.id);
        return {
          ...rest,
          totalPaidDA: derived ? Number(derived.totalPaidDA) : 0,
          remainingBalanceDA: derived ? Number(derived.remainingBalanceDA) : plan.totalPriceDA,
        };
      });

      return patient;
    },
    { userId: requestingUser.id, patientId: id }
  );
}

/**
 * Upsert a medical alert and append an immutable row to `medical_alert_history`.
 */
export async function upsertMedicalAlert(patientId, data, actor, ipAddress) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  const existing = await prisma.medicalAlert.findUnique({ where: { patientId } });
  const now = new Date();
  const { changeNote, ...alertFields } = data;

  let suspendedById = existing?.suspendedById ?? null;
  let suspendedAt = existing?.suspendedAt ?? null;
  if (alertFields.isTreatmentSuspended === true && !existing?.isTreatmentSuspended) {
    suspendedById = actor.id;
    suspendedAt = now;
  } else if (alertFields.isTreatmentSuspended === false) {
    suspendedById = null;
    suspendedAt = null;
  }

  return prisma.$transaction(async (tx) => {
    const medicalAlert = await tx.medicalAlert.upsert({
      where: { patientId },
      create: {
        patientId,
        enteredById: actor.id,
        ...alertFields,
        suspendedById,
        suspendedAt,
      },
      update: {
        ...alertFields,
        enteredById: actor.id,
        suspendedById,
        suspendedAt,
      },
    });

    await tx.medicalAlertHistory.create({
      data: {
        medicalAlertId: medicalAlert.id,
        patientId,
        hasHeartProblem: medicalAlert.hasHeartProblem,
        heartControlled: medicalAlert.heartControlled,
        hasDiabetes: medicalAlert.hasDiabetes,
        diabetesControlled: medicalAlert.diabetesControlled,
        hasHighBloodPressure: medicalAlert.hasHighBloodPressure,
        hypertensionControlled: medicalAlert.hypertensionControlled,
        allergies: medicalAlert.allergies,
        allergiesControlled: medicalAlert.allergiesControlled,
        hasAnticoagulants: medicalAlert.hasAnticoagulants,
        anticoagulantsControlled: medicalAlert.anticoagulantsControlled,
        isPregnant: medicalAlert.isPregnant,
        pregnancyControlled: medicalAlert.pregnancyControlled,
        otherConditions: medicalAlert.otherConditions,
        otherControlled: medicalAlert.otherControlled,
        isTreatmentSuspended: medicalAlert.isTreatmentSuspended,
        suspensionReason: medicalAlert.suspensionReason,
        suspendedById: medicalAlert.suspendedById,
        suspendedAt: medicalAlert.suspendedAt,
        recordedById: actor.id,
        changeNote: changeNote || null,
      },
    });

    const hasRisk =
      medicalAlert.hasHeartProblem ||
      medicalAlert.hasDiabetes ||
      medicalAlert.hasHighBloodPressure ||
      medicalAlert.hasAnticoagulants ||
      medicalAlert.isPregnant ||
      (medicalAlert.allergies && medicalAlert.allergies.length > 0) ||
      medicalAlert.isTreatmentSuspended;

    await tx.patient.update({
      where: { id: patientId },
      data: { hasRiskAlert: hasRisk },
    });

    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'MEDICAL_ALERT_UPDATED',
      objectType: 'MedicalAlert',
      objectId: medicalAlert.id,
      beforeJson: existing || null,
      afterJson: medicalAlert,
      ipAddress,
    });

    return medicalAlert;
  });
}

export async function getMedicalAlertHistory(patientId) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  return prisma.medicalAlertHistory.findMany({
    where: { patientId },
    orderBy: { recordedAt: 'desc' },
    include: { recordedBy: { select: { id: true, fullName: true, role: true } } },
  });
}

export async function recordOraliaConsent(patientId, data, actor, ipAddress) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  return prisma.$transaction(async (tx) => {
    const consent = await tx.oraliaConsent.create({
      data: {
        patientId,
        accepted: data.accepted,
        withdrawnAt: data.accepted ? null : (data.withdrawnAt || new Date()),
        recordedById: actor.id,
        notes: data.notes ?? null,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: data.accepted ? 'ORALIA_CONSENT_ACCEPTED' : 'ORALIA_CONSENT_WITHDRAWN',
      objectType: 'OraliaConsent',
      objectId: consent.id,
      afterJson: consent,
      ipAddress,
    });
    return consent;
  });
}

export async function getOraliaConsents(patientId) {
  const patient = await prisma.patient.findFirst({ where: { id: patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);
  return prisma.oraliaConsent.findMany({
    where: { patientId },
    orderBy: { consentedAt: 'desc' },
  });
}
