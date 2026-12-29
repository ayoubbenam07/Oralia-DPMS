import prisma from '../../config/db.js';
import * as paymentsService from '../payments/payments.service.js';
import * as plansService from '../plans/plans.service.js';

const localToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());
const addDays = (value, amount) => { const date = new Date(`${value}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + amount); return date.toISOString().slice(0, 10); };
const bounds = (from, to) => ({ start: new Date(`${from}T00:00:00+01:00`), end: new Date(`${addDays(to, 1)}T00:00:00+01:00`), startDate: new Date(`${from}T00:00:00.000Z`), endDate: new Date(`${addDays(to, 1)}T00:00:00.000Z`) });
const unavailable = (reason) => ({ available: false, message: reason, rows: [] });

function defaultPeriod() {
  const now = localToday();
  return { from: `${now.slice(0, 7)}-01`, to: now };
}

export async function getReport(reportKey, range = {}) {
  const defaults = defaultPeriod();
  const period = { from: range.to && !range.from ? `${range.to.slice(0, 7)}-01` : (range.from ?? defaults.from), to: range.from && !range.to ? range.from : (range.to ?? defaults.to) };
  if (period.from > period.to) throw Object.assign(new Error('La période de début doit précéder la période de fin.'), { statusCode: 400 });
  const dates = bounds(period.from, period.to);
  if (['satisfaction', 'lab-stock'].includes(reportKey)) {
    const messages = {
      satisfaction: 'Aucune source de réponses de satisfaction ou de NPS n’est configurée.',
      'lab-stock': 'Les délais laboratoire et les seuils de surveillance du stock ne sont pas disponibles dans les données actuelles.',
    };
    return { reportKey, period, ...unavailable(messages[reportKey]) };
  }
  if (reportKey === 'demographics') {
    const patients = await prisma.patient.findMany({
      where: { isArchived: false },
      select: { sex: true, commune: true, dateOfBirth: true },
    });
    const bySex = { M: 0, F: 0, UNSPECIFIED: 0 };
    const byCommune = new Map();
    const nowYear = new Date().getUTCFullYear();
    const ageBands = { '0-17': 0, '18-35': 0, '36-55': 0, '56+': 0, UNKNOWN: 0 };
    for (const p of patients) {
      bySex[p.sex || 'UNSPECIFIED'] += 1;
      const comm = p.commune?.trim() || 'Non renseignée';
      byCommune.set(comm, (byCommune.get(comm) ?? 0) + 1);
      if (!p.dateOfBirth) {
        ageBands.UNKNOWN += 1;
      } else {
        const age = nowYear - new Date(p.dateOfBirth).getUTCFullYear();
        if (age < 18) ageBands['0-17'] += 1;
        else if (age <= 35) ageBands['18-35'] += 1;
        else if (age <= 55) ageBands['36-55'] += 1;
        else ageBands['56+'] += 1;
      }
    }
    return {
      reportKey,
      period,
      available: true,
      totalPatients: patients.length,
      bySex,
      ageBands,
      rows: [...byCommune.entries()].map(([commune, count]) => ({ commune, count })),
    };
  }
  if (reportKey === 'receivables') {
    return { reportKey, period, available: true, ...(await paymentsService.getReceivables({ role: 'DENTIST', id: null })) };
  }
  if (reportKey === 'estimates') {
    const estimates = await plansService.getEstimates({ from: period.from, to: period.to });
    const rows = estimates.estimates;
    const started = rows.filter((item) => item.startedAt).length;
    const completed = rows.filter((item) => item.completedAt).length;
    const bands = [
      { key: 'Présentés', totalDA: estimates.presentedCount },
      { key: 'Acceptés', totalDA: estimates.acceptedCount },
      { key: 'Commencés', totalDA: started },
      { key: 'Terminés', totalDA: completed },
    ];
    return { reportKey, period, available: true, presented: estimates.presentedCount, accepted: estimates.acceptedCount, acceptancePercentage: estimates.acceptancePercentage, started, completed, funnel: bands.map((b) => ({ label: b.key, count: b.totalDA })), rows };
  }
  if (reportKey === 'retention') {
    const patients = await prisma.patient.findMany({ where: { createdAt: { gte: dates.start, lt: dates.end } }, select: { id: true, createdAt: true, clinicalSessions: { select: { sessionDate: true }, orderBy: { sessionDate: 'asc' } } } });
    const retained = patients.filter((patient) => patient.clinicalSessions.some((session) => session.sessionDate.getTime() >= patient.createdAt.getTime() + 90 * 86400000)).length;
    const oldPatients = await prisma.patient.findMany({
      where: {
        createdAt: { lt: dates.start },
        treatmentPlans: { some: { isCompleted: false } },
      },
      select: { id: true, clinicalSessions: { select: { sessionDate: true }, orderBy: { sessionDate: 'desc' }, take: 1 } },
    });
    const cutoff = new Date(dates.end.getTime() - 180 * 86400000);
    const lost = oldPatients.filter((patient) => !patient.clinicalSessions[0] || patient.clinicalSessions[0].sessionDate < cutoff).length;
    return { reportKey, period, available: true, newPatientCount: patients.length, retainedNewPatients: retained, retentionPercentage: patients.length ? Math.round(retained / patients.length * 100) : 0, lostFollowupPatients: lost };
  }

  const [appointments, queue, paymentRows, patientCount] = await Promise.all([
    prisma.appointment.findMany({ where: { appointmentDate: { gte: dates.startDate, lt: dates.endDate } }, select: { appointmentDate: true, status: true, isNewPatientSlot: true } }),
    prisma.waitingQueueItem.findMany({ where: { checkedInAt: { gte: dates.start, lt: dates.end } }, select: { checkedInAt: true, enteredChairAt: true, calledBackAt: true, status: true } }),
    prisma.payment.findMany({ where: { paymentDate: { gte: dates.start, lt: dates.end } }, select: { amountPaidDA: true, paymentDate: true, treatmentPlan: { select: { workCategory: true } } } }),
    prisma.patient.count({ where: { createdAt: { gte: dates.start, lt: dates.end } } }),
  ]);
  const dayCount = Math.max(1, Math.round((dates.end.getTime() - dates.start.getTime()) / 86400000));
  const doneVisits = queue.filter((item) => item.status === 'DONE').length;
  const patientsPerDay = Math.round((doneVisits / dayCount) * 10) / 10;
  const revenueDA = paymentRows.reduce((sum, row) => sum + row.amountPaidDA, 0);
  const noShows = appointments.filter((item) => item.status === 'NO_SHOW').length;
  const activeAppointments = appointments.filter((item) => item.status !== 'CANCELLED').length;
  const completed = appointments.filter((item) => item.status === 'COMPLETED').length;
  const waits = queue.filter((item) => item.enteredChairAt && item.enteredChairAt >= item.checkedInAt).map((item) => (item.enteredChairAt.getTime() - item.checkedInAt.getTime()) / 60000);
  const averageWait = waits.length ? Math.round(waits.reduce((sum, value) => sum + value, 0) / waits.length) : 0;
  const under20MinutesPercentage = waits.length ? Math.round((waits.filter((v) => v < 20).length / waits.length) * 100) : 0;
  const categoryTotals = new Map();
  const monthlyTotals = new Map();
  const localMonthFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit' });
  for (const payment of paymentRows) {
    categoryTotals.set(payment.treatmentPlan.workCategory, (categoryTotals.get(payment.treatmentPlan.workCategory) ?? 0) + payment.amountPaidDA);
    const monthKey = localMonthFmt.format(payment.paymentDate).slice(0, 7);
    monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) ?? 0) + payment.amountPaidDA);
  }
  const rows = [...categoryTotals.entries()].map(([category, totalDA]) => ({ category, totalDA }));
  const trend = [...monthlyTotals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, totalDA]) => ({ month, totalDA }));

  if (reportKey === 'revenue') return { reportKey, period, available: true, revenueDA, rows, trend };
  if (reportKey === 'waiting') {
    const distribution = [
      { label: '0–10 min', count: waits.filter((v) => v <= 10).length },
      { label: '11–20 min', count: waits.filter((v) => v > 10 && v <= 20).length },
      { label: '21–30 min', count: waits.filter((v) => v > 20 && v <= 30).length },
      { label: 'Plus de 30 min', count: waits.filter((v) => v > 30).length },
    ];
    return { reportKey, period, available: true, averageMinutes: averageWait, under20MinutesPercentage, measuredIntervals: waits.length, distribution, rows: distribution };
  }
  if (reportKey === 'activity') return { reportKey, period, available: true, patientsPerDay, completedVisits: doneVisits, averageWaitMinutes: averageWait, estimatedTimeGainedMinutes: queue.filter((item) => item.calledBackAt).length * 18, queueVisits: queue.length };
  if (reportKey === 'acquisition') return { reportKey, period, available: true, newPatients: patientCount, targetPercentage: 40, sourceAvailable: false, acquisitionSources: unavailable('Aucune source d’acquisition n’est enregistrée pour les patients.') };
  if (reportKey === 'absences') return { reportKey, period, available: true, noShows, appointments: activeAppointments, absenceRate: activeAppointments ? Math.round(noShows / activeAppointments * 1000) / 10 : 0, referencePercentage: 25 };
  if (reportKey === 'overview') return { reportKey, period, available: true, newPatients: patientCount, newPatientTargetPercentage: 40, noShows, appointmentCount: activeAppointments, absenceRate: activeAppointments ? Math.round(noShows / activeAppointments * 1000) / 10 : 0, patientsPerDay, revenueDA, revenueByCategory: rows, rows, trend, completedAppointments: completed };
  return unavailable('Ce rapport n’est pas disponible.');
}

const monthOf = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit' }).format(date).slice(0, 7);

export async function runBuilder(input) {
  const byDimension = input.dimension;
  const dates = bounds(input.from, input.to);
  if (input.measure === 'collections') {
    const payments = await prisma.payment.findMany({
      where: { paymentDate: { gte: dates.start, lt: dates.end } },
      select: { amountPaidDA: true, paymentDate: true, paymentMethod: true, treatmentPlan: { select: { workCategory: true } } },
    });
    const buckets = new Map();
    for (const p of payments) {
      const key = byDimension === 'category' ? p.treatmentPlan.workCategory : byDimension === 'status' ? p.paymentMethod : monthOf(p.paymentDate);
      buckets.set(key, (buckets.get(key) ?? 0) + p.amountPaidDA);
    }
    const rows = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, totalDA]) => ({ [byDimension]: key, totalDA }));
    return { reportKey: 'builder', period: { from: input.from, to: input.to }, available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows };
  }
  if (input.measure === 'appointments') {
    if (byDimension === 'category') return { reportKey: 'builder', period: { from: input.from, to: input.to }, measure: input.measure, dimension: byDimension, chartType: input.chartType, ...unavailable('Les rendez-vous ne sont pas rattachés à une catégorie de soins.') };
    const appts = await prisma.appointment.findMany({
      where: { appointmentDate: { gte: dates.startDate, lt: dates.endDate } },
      select: { appointmentDate: true, status: true },
    });
    const buckets = new Map();
    for (const a of appts) {
      const key = byDimension === 'status' ? a.status : a.appointmentDate.toISOString().slice(0, 7);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    const rows = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => ({ [byDimension]: key, count }));
    return { reportKey: 'builder', period: { from: input.from, to: input.to }, available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows };
  }
  if (input.measure === 'newPatients') {
    if (byDimension !== 'month') return { reportKey: 'builder', period: { from: input.from, to: input.to }, measure: input.measure, dimension: byDimension, chartType: input.chartType, ...unavailable('Les nouveaux patients ne sont groupables que par période.') };
    const patients = await prisma.patient.findMany({
      where: { createdAt: { gte: dates.start, lt: dates.end } },
      select: { createdAt: true },
    });
    const buckets = new Map();
    for (const p of patients) {
      const key = monthOf(p.createdAt);
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    const rows = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => ({ month: key, count }));
    return { reportKey: 'builder', period: { from: input.from, to: input.to }, available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows };
  }
  const estimates = await plansService.getEstimates({ from: input.from, to: input.to });
  const presented = estimates.estimates.filter((e) => {
    if (!e.presentedAt) return false;
    const t = new Date(e.presentedAt).getTime();
    return t >= dates.start.getTime() && t < dates.end.getTime();
  });
  const buckets = new Map();
  for (const e of presented) {
    const key = byDimension === 'category' ? (e.currentVersion?.workCategory ?? 'INCONNU') : byDimension === 'status' ? e.status : monthOf(new Date(e.presentedAt));
    const entry = buckets.get(key) ?? { presented: 0, accepted: 0 };
    entry.presented += 1;
    if (e.status === 'ACCEPTED' && e.acceptedAt && new Date(e.acceptedAt).getTime() < dates.end.getTime()) entry.accepted += 1;
    buckets.set(key, entry);
  }
  const rows = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, val]) => ({
    [byDimension]: key,
    presented: val.presented,
    accepted: val.accepted,
    percentage: val.presented ? Math.round((val.accepted / val.presented) * 100) : 0,
  }));
  return { reportKey: 'builder', period: { from: input.from, to: input.to }, available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows };
}
