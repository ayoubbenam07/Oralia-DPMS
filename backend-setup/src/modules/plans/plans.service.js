import prisma from '../../config/db.js';

const fail = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const dateValue = (value) => new Date(`${value}T00:00:00.000Z`);
const localToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());

export async function getClinicActs() {
  const today = dateValue(localToday());
  return prisma.clinicAct.findMany({ where: { effectiveFrom: { lte: today }, OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: today } }] }, orderBy: { name: 'asc' }, select: { id: true, name: true, category: true, tariffDA: true } });
}

export async function getEstimates({ from, to }) {
  const today = localToday();
  const fromStr = from || `${today.slice(0, 7)}-01`;
  const toStr = to || today;
  const fromDate = new Date(`${fromStr}T00:00:00+01:00`);
  const toDay = new Date(`${toStr}T00:00:00Z`);
  toDay.setUTCDate(toDay.getUTCDate() + 1);
  const toDate = new Date(`${toDay.toISOString().slice(0, 10)}T00:00:00+01:00`);
  const estimates = await prisma.treatmentEstimate.findMany({
    where: {
      OR: [
        { versions: { some: { presentedAt: { gte: fromDate, lt: toDate } } } },
        { status: 'DRAFT' },
        { createdAt: { gte: fromDate, lt: toDate } },
      ],
    },
    include: { patient: { select: { id: true, surname: true, firstName: true } }, versions: { orderBy: { version: 'desc' } } },
    orderBy: [{ createdAt: 'desc' }],
  });
  const presentedEstimates = estimates.filter((estimate) =>
    estimate.versions.some((version) => version.presentedAt && version.presentedAt >= fromDate && version.presentedAt < toDate)
  );
  const acceptedCount = presentedEstimates.filter(
    (estimate) => estimate.status === 'ACCEPTED' && estimate.acceptedAt && estimate.acceptedAt < toDate
  ).length;
  return {
    period: { from: fromStr, to: toStr },
    presentedCount: presentedEstimates.length,
    acceptedCount,
    acceptancePercentage: presentedEstimates.length ? Math.round((acceptedCount / presentedEstimates.length) * 100) : 0,
    estimates: estimates.map((estimate) => ({
      id: estimate.id,
      patientId: estimate.patientId,
      patientName: `${estimate.patient.surname} ${estimate.patient.firstName}`,
      status: estimate.status,
      createdAt: estimate.createdAt,
      presentedAt: estimate.versions.find((version) => version.presentedAt && version.presentedAt >= fromDate && version.presentedAt < toDate)?.presentedAt ?? estimate.presentedAt,
      acceptedAt: estimate.acceptedAt,
      startedAt: estimate.startedAt,
      completedAt: estimate.completedAt,
      currentVersion: estimate.versions[0] ?? null,
      versionCount: estimate.versions.length,
    })),
  };
}

export async function createEstimate(data, createdById) {
  const patient = await prisma.patient.findUnique({ where: { id: data.patientId }, select: { id: true } });
  if (!patient) throw fail('Patient introuvable.', 404);
  return prisma.treatmentEstimate.create({
    data: { patientId: data.patientId, createdById, versions: { create: { version: 1, workCategory: data.workCategory, description: data.description, totalPriceDA: data.totalPriceDA } } },
    include: { versions: true },
  });
}

export async function reviseEstimate(id, data) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "TreatmentEstimate" WHERE "id" = ${id} FOR UPDATE`;
    const estimate = await tx.treatmentEstimate.findUnique({ where: { id }, include: { versions: { orderBy: { version: 'desc' }, take: 1 } } });
    if (!estimate) throw fail('Devis introuvable.', 404);
    if (['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'].includes(estimate.status)) throw fail('Ce devis ne peut plus être révisé.', 409);
    const nextVersion = (estimate.versions[0]?.version ?? 0) + 1;
    const claimed = await tx.treatmentEstimate.updateMany({ where: { id, status: estimate.status }, data: { status: 'DRAFT', presentedAt: null } });
    if (claimed.count !== 1) throw fail('Le devis a été modifié. Actualisez puis réessayez.', 409);
    return tx.treatmentEstimateVersion.create({ data: { estimateId: id, version: nextVersion, workCategory: data.workCategory, description: data.description, totalPriceDA: data.totalPriceDA } });
  });
}

export async function transitionEstimate(id, status) {
  return prisma.$transaction(async (tx) => {
  await tx.$queryRaw`SELECT "id" FROM "TreatmentEstimate" WHERE "id" = ${id} FOR UPDATE`;
  const estimate = await tx.treatmentEstimate.findUnique({ where: { id }, include: { versions: { orderBy: { version: 'desc' }, take: 1 } } });
  if (!estimate) throw fail('Devis introuvable.', 404);
  const now = new Date();
  if (status === 'PRESENTED' && estimate.status === 'DRAFT') {
    const current = estimate.versions[0];
    if (!current) throw fail('Le devis ne contient aucune version.', 409);
    const claimed = await tx.treatmentEstimate.updateMany({ where: { id, status: 'DRAFT' }, data: { status, presentedAt: now } });
    if (claimed.count !== 1) throw fail('Le devis a été modifié. Actualisez puis réessayez.', 409);
    await tx.treatmentEstimateVersion.update({ where: { id: current.id }, data: { presentedAt: now } });
    const updated = await tx.treatmentEstimate.findUnique({ where: { id } });
    return updated;
  }
  if (['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'].includes(status) && estimate.status === 'PRESENTED') {
    const updated = await tx.treatmentEstimate.updateMany({ where: { id, status: 'PRESENTED' }, data: { status, ...(status === 'ACCEPTED' ? { acceptedAt: now } : {}) } });
    if (updated.count !== 1) throw fail('Le devis a été modifié. Actualisez puis réessayez.', 409);
    return tx.treatmentEstimate.findUnique({ where: { id } });
  }
  if (status === 'STARTED' && estimate.status === 'ACCEPTED' && !estimate.startedAt) { const updated = await tx.treatmentEstimate.updateMany({ where: { id, status: 'ACCEPTED', startedAt: null }, data: { startedAt: now } }); if (updated.count !== 1) throw fail('Transition de statut non autorisée.', 409); return tx.treatmentEstimate.findUnique({ where: { id } }); }
  if (status === 'COMPLETED' && estimate.startedAt && !estimate.completedAt) { const updated = await tx.treatmentEstimate.updateMany({ where: { id, startedAt: estimate.startedAt, completedAt: null }, data: { completedAt: now } }); if (updated.count !== 1) throw fail('Transition de statut non autorisée.', 409); return tx.treatmentEstimate.findUnique({ where: { id } }); }
  throw fail('Transition de statut non autorisée.', 409);
  });
}

export async function createCareSheet({ patientId, actId, sessionDate, organism }, preparedById) {
  const [patient, act] = await Promise.all([
    prisma.patient.findUnique({ where: { id: patientId }, select: { id: true, surname: true, firstName: true } }),
    prisma.clinicAct.findUnique({ where: { id: actId } }),
  ]);
  if (!patient) throw fail('Patient introuvable.', 404);
  if (!act) throw fail('Acte de référence introuvable.', 404);
  const snapshot = { patientName: `${patient.surname} ${patient.firstName}`, actName: act.name, actCategory: act.category, sessionDate, organism };
  return prisma.careSheet.create({ data: { patientId, actName: act.name, actCategory: act.category, sessionDate: dateValue(sessionDate), organism, preparedById, snapshot } });
}

export async function getCareSheets(patientId) {
  return prisma.careSheet.findMany({ where: patientId ? { patientId } : undefined, orderBy: { createdAt: 'desc' }, take: 100, include: { patient: { select: { surname: true, firstName: true } } } });
}
