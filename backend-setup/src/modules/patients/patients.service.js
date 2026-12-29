import prisma from '../../config/db.js';

/**
 * Search patients with optional filters and pagination.
 */
export async function searchPatients({ search, status, isNewPatient, hasRiskAlert, page = 1, limit = 50 }) {
  const where = {};

  if (search) {
    where.OR = [
      { surname: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { telephone: { contains: search, mode: 'insensitive' } },
      { dossierId: { contains: search, mode: 'insensitive' } },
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
 * Create a new patient record with an auto-generated dossierId.
 */
export async function createPatient(data) {
  const count = await prisma.patient.count();
  const dossierId = `ORL-${new Date().getFullYear()}-${String(count + 101).padStart(4, '0')}`;
  const patient = await prisma.patient.create({
    data: {
      surname: data.surname,
      firstName: data.firstName,
      telephone: data.telephone,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      gender: data.gender || null,
      address: data.address || null,
      commune: data.commune || 'Bouira',
      profession: data.profession || null,
      oraliaConsent: Boolean(data.oraliaConsent),
      isNewPatient: data.isNewPatient ?? true,
      dossierId,
    },
    include: {
      medicalAlert: true,
      allergies: true,
    },
  });
  return patient;
}

/**
 * Fetch a patient's full profile with related data (role-scoped).
 */
export async function getPatientById(id, requestingUser) {
  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      medicalAlert: true,
      allergies: { orderBy: { recordedAt: 'desc' } },
      odontogramTeeth: { orderBy: { fdi: 'asc' } },
      perioSites: { orderBy: { fdi: 'asc' } },
      imagingItems: { orderBy: { date: 'desc' } },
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
      treatmentPlans: {
        orderBy: [{ isCompleted: 'asc' }, { startDate: 'desc' }],
      },
      clinicalSessions: {
        orderBy: { sessionDate: 'desc' },
        include: { recordedBy: { select: { fullName: true } } },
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
    patient.treatmentPlans = patient.treatmentPlans.map(
      ({ totalPriceDA, totalPaidDA, remainingBalanceDA, ...plan }) => plan
    );
  } else if (requestingUser.role === 'INFORMATICIENNE') {
    patient.treatmentPlans = patient.treatmentPlans.map(
      ({ totalPaidDA, remainingBalanceDA, ...plan }) => plan
    );
  }

  return patient;
}

export async function upsertMedicalAlert(patientId, data, enteredById) {
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  const medicalAlert = await prisma.medicalAlert.upsert({
    where: { patientId },
    create: { patientId, enteredById, ...data },
    update: { ...data, enteredById },
  });

  const allergyCount = await prisma.patientAllergy.count({ where: { patientId } });
  const hasRisk =
    medicalAlert.hasHeartProblem ||
    medicalAlert.hasDiabetes ||
    medicalAlert.hasHighBloodPressure ||
    medicalAlert.hasBleedingDisorder ||
    medicalAlert.isTreatmentSuspended ||
    allergyCount > 0;

  await prisma.patient.update({
    where: { id: patientId },
    data: { hasRiskAlert: hasRisk },
  });

  return medicalAlert;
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
