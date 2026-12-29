import prisma from '../../config/db.js';
import { withDbRole, writeAuditLog } from '../../config/dbContext.js';
import { normalizePhone, httpError } from '../../utils/dental.util.js';

/**
 * Search active (non-archived) patients with optional filters and pagination.
 */
export async function searchPatients({ search, status, isNewPatient, hasRiskAlert, includeArchived, page, limit }, requestingUser) {
  const where = {};

  if (!(includeArchived && requestingUser?.role === 'DENTIST')) {
    where.isArchived = false;
  }
  if (search) {
    where.OR = [
      { surname: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { telephone: { contains: search, mode: 'insensitive' } },
      { dossierId: { contains: search, mode: 'insensitive' } },
      { fileNumber: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (status && status !== 'ALL') {
    where.status = status;
  }

  if (isNewPatient !== undefined) {
    where.isNewPatient = isNewPatient === true || isNewPatient === 'true';
  }

  if (hasRiskAlert !== undefined) {
    where.hasRiskAlert = hasRiskAlert === true || hasRiskAlert === 'true';
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [patients, total] = await Promise.all([
    prisma.patient.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
      include: {
        medicalAlert: true,
        allergies: true,
        treatmentPlans: {
          select: { totalPriceDA: true, totalPaidDA: true, remainingBalanceDA: true },
        },
        clinicalSessions: {
          take: 1,
          orderBy: { sessionDate: 'desc' },
        },
      },
      },
    }),
    prisma.patient.count({ where }),
  ]);

  return {
    patients,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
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
    const count = await tx.patient.count();
    const dossierId = `ORL-${new Date().getFullYear()}-${String(count + 101).padStart(4, '0')}`;
    const created = await tx.patient.create({
      data: {
        dossierId,
        surname: data.surname,
        firstName: data.firstName,
        telephone: data.telephone,
        normalizedPhone: normalized,
        phoneShared: data.phoneShared ?? false,
        birthDate: data.birthDate ? new Date(data.birthDate) : (data.dateOfBirth ?? null),
        dateOfBirth: data.dateOfBirth ?? (data.birthDate ? new Date(data.birthDate) : null),
        gender: data.gender ?? data.sex ?? null,
        sex: data.sex ?? data.gender ?? null,
        address: data.address ?? null,
        commune: data.commune ?? 'Bouira',
        profession: data.profession ?? null,
        oraliaConsent: Boolean(data.oraliaConsent),
        emergencyContactName: data.emergencyContactName ?? null,
        emergencyContactPhone: data.emergencyContactPhone ?? null,
        noSmartphone: data.noSmartphone ?? false,
        isNewPatient: data.isNewPatient ?? true,
      },
      include: {
        medicalAlert: true,
        allergies: true,
      },
    });
    if (actor?.id) {
      await writeAuditLog(tx, {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'PATIENT_CREATED',
        objectType: 'Patient',
        objectId: created.id,
        afterJson: { fileNumber: created.fileNumber, dossierId: created.dossierId, surname: created.surname, firstName: created.firstName },
        ipAddress,
      });
    }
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
  if (data.birthDate !== undefined) updateData.birthDate = data.birthDate ? new Date(data.birthDate) : null;
  if (data.sex !== undefined) updateData.sex = data.sex;
  if (data.gender !== undefined) updateData.gender = data.gender;
  if (data.address !== undefined) updateData.address = data.address;
  if (data.commune !== undefined) updateData.commune = data.commune;
  if (data.profession !== undefined) updateData.profession = data.profession;
  if (data.oraliaConsent !== undefined) updateData.oraliaConsent = data.oraliaConsent;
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
          ...(canSeeClinical
            ? {
                medicalAlert: true,
                allergies: { orderBy: { recordedAt: 'desc' } },
                odontogramTeeth: { orderBy: { fdi: 'asc' } },
                perioSites: { orderBy: { fdi: 'asc' } },
                imagingItems: { orderBy: { date: 'desc' } },
              }
            : {}),
          documents: { orderBy: { createdAt: 'desc' } },
          communications: { orderBy: { sentAt: 'desc' } },
          notesTasks: { orderBy: { createdAt: 'desc' } },
          familyLinks: {
            include: {
              relatedPatient: {
                select: { id: true, firstName: true, surname: true, dossierId: true, telephone: true },
              },
            },
          },
          ...(canSeeClinical
            ? {
                clinicalSessions: {
                  where: { isArchived: false },
                  orderBy: { sessionDate: 'desc' },
                  include: { recordedBy: { select: { fullName: true } } },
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

    const allergyCount = await tx.patientAllergy.count({ where: { patientId } });
    const hasRisk =
      medicalAlert.hasHeartProblem ||
      medicalAlert.hasDiabetes ||
      medicalAlert.hasHighBloodPressure ||
      medicalAlert.hasBleedingDisorder ||
      medicalAlert.hasAnticoagulants ||
      medicalAlert.isPregnant ||
      (medicalAlert.allergies && medicalAlert.allergies.length > 0) ||
      allergyCount > 0 ||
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
}

export async function updateAnamnesis(patientId, { anamnesis, allergies }, enteredById, staffName) {
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  const result = await prisma.$transaction(async (tx) => {
    const alert = await tx.medicalAlert.upsert({
      where: { patientId },
      create: { patientId, enteredById, ...anamnesis },
      update: { ...anamnesis, enteredById },
    });

    await tx.patientAllergy.deleteMany({ where: { patientId } });
    if (allergies.length > 0) {
      await tx.patientAllergy.createMany({
        data: allergies.map((a) => ({
          patientId,
          substance: a.substance,
          classTag: a.classTag || 'OTHER',
          severity: a.severity || 'MODERATE',
          reaction: a.reaction || '',
          recordedBy: a.recordedBy || staffName,
        })),
      });
    }

    const hasRisk =
      alert.hasHeartProblem ||
      alert.hasDiabetes ||
      alert.hasHighBloodPressure ||
      alert.hasBleedingDisorder ||
      alert.isTreatmentSuspended ||
      allergies.length > 0;

    await tx.patient.update({
      where: { id: patientId },
      data: { hasRiskAlert: hasRisk },
    });

    return alert;
  });

  return result;
}

export async function upsertToothRecord(patientId, fdi, data) {
  return prisma.patientToothRecord.upsert({
    where: { patientId_fdi: { patientId, fdi: Number(fdi) } },
    create: {
      patientId,
      fdi: Number(fdi),
      condition: data.condition,
      surfaces: data.surfaces,
      notes: data.notes,
      history: data.history,
    },
    update: {
      condition: data.condition,
      surfaces: data.surfaces,
      notes: data.notes,
      history: data.history,
    },
  });
}

export async function upsertPerioSites(patientId, sites) {
  return prisma.$transaction(
    sites.map((site) =>
      prisma.patientPerioSite.upsert({
        where: { patientId_fdi: { patientId, fdi: site.fdi } },
        create: {
          patientId,
          fdi: site.fdi,
          pocketDepths: site.pocketDepths,
          bleeding: site.bleeding,
          mobility: site.mobility,
          recessionMm: site.recessionMm,
        },
        update: {
          pocketDepths: site.pocketDepths,
          bleeding: site.bleeding,
          mobility: site.mobility,
          recessionMm: site.recessionMm,
        },
      })
    )
  );
}

export async function addClinicalHistory(patientId, data, recordedById) {
  const validCategories = [
    'SOINS_CONSERVATEURS',
    'ORTHOPEDIE_DENTO_FACIALE',
    'IMPLANTS',
    'CHIRURGIE',
    'PARODONTOLOGIE',
    'PROTHESE_FIXE',
    'PROTHESE_AMOVIBLE',
    'BLANCHIMENT',
    'TRAITEMENT_MEDICAMENTEUX',
  ];
  const category = validCategories.includes(data.category)
    ? data.category
    : 'SOINS_CONSERVATEURS';

  const session = await prisma.clinicalSession.create({
    data: {
      patientId,
      sessionDate: data.date ? new Date(data.date) : new Date(),
      workPerformed: category,
      progressNotes: `${data.act}${data.notes ? ` — ${data.notes}` : ''}`,
      recordedById,
    },
  });

  await prisma.patient.update({
    where: { id: patientId },
    data: { isNewPatient: false },
  });

  return session;
}

export async function addImagingItem(patientId, data, staffName) {
  return prisma.patientImaging.create({
    data: {
      patientId,
      title: data.title,
      modality: data.modality,
      date: data.date ? new Date(data.date) : new Date(),
      toothFdi: data.toothFdi ?? null,
      notes: data.notes || '',
      uploadedBy: data.uploadedBy || staffName,
    },
  });
}

export async function addDocument(patientId, data, staffName) {
  return prisma.patientDocument.create({
    data: {
      patientId,
      title: data.title,
      type: data.type,
      signed: Boolean(data.signed),
      createdBy: data.createdBy || staffName,
      notes: data.notes || null,
    },
  });
}

export async function addCommunication(patientId, data, staffName) {
  return prisma.patientCommunication.create({
    data: {
      patientId,
      channel: data.channel,
      direction: data.direction || 'OUTBOUND',
      subject: data.subject,
      message: data.message,
      status: data.status || 'DELIVERED',
      author: data.author || staffName,
    },
  });
}

export async function upsertNoteTask(patientId, data, staffName) {
  if (data.id) {
    const existing = await prisma.patientNoteTask.findUnique({ where: { id: data.id } });
    if (existing && existing.patientId === patientId) {
      return prisma.patientNoteTask.update({
        where: { id: data.id },
        data: {
          kind: data.kind,
          title: data.title,
          body: data.body,
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          assignedTo: data.assignedTo || null,
          done: data.done,
        },
      });
    }
  }
  return prisma.patientNoteTask.create({
    data: {
      patientId,
      kind: data.kind,
      title: data.title,
      body: data.body || '',
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      assignedTo: data.assignedTo || null,
      done: Boolean(data.done),
      author: data.author || staffName,
    },
  });
}

export async function addFamilyLink(patientId, { relatedPatientId, relation }) {
  return prisma.patientFamilyLink.upsert({
    where: { patientId_relatedPatientId: { patientId, relatedPatientId } },
    create: { patientId, relatedPatientId, relation },
    update: { relation },
    include: {
      relatedPatient: {
        select: { id: true, firstName: true, surname: true, dossierId: true, telephone: true },
      },
    },
  });
}

export async function updatePatientStatus(patientId, status) {
  return prisma.patient.update({
    where: { id: patientId },
    data: { status },
  });
}

export async function listDuplicateCandidates() {
  const patients = await prisma.patient.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { createdAt: 'asc' },
    select: { id: true, firstName: true, surname: true, telephone: true, dossierId: true },
  });

  const pairs = [];
  for (let i = 0; i < patients.length; i++) {
    for (let j = i + 1; j < patients.length; j++) {
      const a = patients[i];
      const b = patients[j];
      const sameName =
        a.surname.trim().toLowerCase() === b.surname.trim().toLowerCase() &&
        a.firstName.trim().toLowerCase() === b.firstName.trim().toLowerCase();
      const samePhone =
        a.telephone.replace(/\s+/g, '') === b.telephone.replace(/\s+/g, '');

      if (sameName || samePhone) {
        pairs.push({
          id: `dup-${a.id}-${b.id}`,
          primaryId: a.id,
          secondaryId: b.id,
          reason: samePhone
            ? 'Numéro de téléphone identique'
            : 'Même nom et prénom',
          confidence: samePhone ? 'HIGH' : 'MEDIUM',
        });
      }
    }
  }
  return pairs;
}

export async function mergePatients({ primaryId, secondaryId }) {
  if (primaryId === secondaryId) {
    const err = new Error('Cannot merge a patient with themselves');
    err.statusCode = 400;
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    await tx.clinicalSession.updateMany({
      where: { patientId: secondaryId },
      data: { patientId: primaryId },
    });
    await tx.patientImaging.updateMany({
      where: { patientId: secondaryId },
      data: { patientId: primaryId },
    });
    await tx.patientDocument.updateMany({
      where: { patientId: secondaryId },
      data: { patientId: primaryId },
    });
    await tx.patientNoteTask.updateMany({
      where: { patientId: secondaryId },
      data: { patientId: primaryId },
    });
    await tx.prescription.updateMany({
      where: { patientId: secondaryId },
      data: { patientId: primaryId },
    });
    await tx.patient.update({
      where: { id: secondaryId },
      data: { status: 'ARCHIVED' },
    });
    return tx.patient.findUnique({ where: { id: primaryId } });
  });
}

export async function importPaperRecords(rows, staffName) {
  const created = [];
  for (const row of rows) {
    const patient = await createPatient({
      surname: row.surname,
      firstName: row.firstName,
      telephone: row.telephone,
      oraliaConsent: false,
      isNewPatient: false,
    });
    if (row.notes) {
      await prisma.patientNoteTask.create({
        data: {
          patientId: patient.id,
          kind: 'NOTE',
          title: 'Import fiche papier',
          body: row.notes,
          done: true,
          author: staffName,
        },
      });
    }
    created.push(patient);
  }
  return created;
}
