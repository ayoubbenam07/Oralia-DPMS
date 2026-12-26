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
  const period = { ...defaultPeriod(), ...range };
  const dates = bounds(period.from, period.to);
  if (['demographics', 'satisfaction', 'lab-stock'].includes(reportKey)) {
    const messages = {
      demographics: 'Les profils patients ne contiennent pas encore de date de naissance ni de commune.',
      satisfaction: 'Aucune source de réponses de satisfaction ou de NPS n’est configurée.',
      'lab-stock': 'Les délais laboratoire et les seuils de surveillance du stock ne sont pas disponibles dans les données actuelles.',
    };
    return { reportKey, period, ...unavailable(messages[reportKey]) };
  }
  if (reportKey === 'receivables') {
    return { reportKey, period, available: true, ...(await paymentsService.getReceivables()) };
  }
  if (reportKey === 'estimates') {
    const estimates = await plansService.getEstimates({ from: period.from, to: period.to });
    const rows = estimates.estimates;
    return { reportKey, period, available: true, presented: estimates.presentedCount, accepted: estimates.acceptedCount, acceptancePercentage: estimates.acceptancePercentage, started: rows.filter((item) => item.startedAt).length, completed: rows.filter((item) => item.completedAt).length, rows };
  }
  if (reportKey === 'retention') {
    const from = new Date(`${period.from}T00:00:00.000Z`);
    const to = dates.endDate;
    const patients = await prisma.patient.findMany({ where: { createdAt: { gte: from, lt: to } }, select: { id: true, createdAt: true, clinicalSessions: { select: { sessionDate: true }, orderBy: { sessionDate: 'asc' } } } });
    const retained = patients.filter((patient) => patient.clinicalSessions.some((session) => session.sessionDate.getTime() >= patient.createdAt.getTime() + 90 * 86400000)).length;
    const oldPatients = await prisma.patient.findMany({ where: { createdAt: { lt: from } }, select: { id: true, clinicalSessions: { select: { sessionDate: true }, orderBy: { sessionDate: 'desc' }, take: 1 } } });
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
  const revenueDA = paymentRows.reduce((sum, row) => sum + row.amountPaidDA, 0);
  const noShows = appointments.filter((item) => item.status === 'NO_SHOW').length;
  const activeAppointments = appointments.filter((item) => item.status !== 'CANCELLED').length;
  const completed = appointments.filter((item) => item.status === 'COMPLETED').length;
  const waits = queue.filter((item) => item.enteredChairAt && item.enteredChairAt >= item.checkedInAt).map((item) => (item.enteredChairAt.getTime() - item.checkedInAt.getTime()) / 60000);
  const averageWait = waits.length ? Math.round(waits.reduce((sum, value) => sum + value, 0) / waits.length) : 0;
  const categoryTotals = new Map();
  for (const payment of paymentRows) categoryTotals.set(payment.treatmentPlan.workCategory, (categoryTotals.get(payment.treatmentPlan.workCategory) ?? 0) + payment.amountPaidDA);
  const rows = [...categoryTotals.entries()].map(([category, totalDA]) => ({ category, totalDA }));

  if (reportKey === 'revenue') return { reportKey, period, available: true, revenueDA, rows };
  if (reportKey === 'waiting') return { reportKey, period, available: true, averageMinutes: averageWait, measuredIntervals: waits.length, distribution: [{ label: '0–10 min', count: waits.filter((v) => v <= 10).length }, { label: '11–20 min', count: waits.filter((v) => v > 10 && v <= 20).length }, { label: '21–30 min', count: waits.filter((v) => v > 20 && v <= 30).length }, { label: 'Plus de 30 min', count: waits.filter((v) => v > 30).length }] };
  if (reportKey === 'activity') return { reportKey, period, available: true, patientsPerDay: queue.filter((item) => item.status === 'DONE').length, averageWaitMinutes: averageWait, estimatedTimeGainedMinutes: queue.filter((item) => item.calledBackAt).length * 18, queueVisits: queue.length };
  if (reportKey === 'acquisition') return { reportKey, period, available: true, newPatients: patientCount, targetPercentage: 40, sourceAvailable: false, acquisitionSources: unavailable('Aucune source d’acquisition n’est enregistrée pour les patients.') };
  if (reportKey === 'absences') return { reportKey, period, available: true, noShows, appointments: activeAppointments, absenceRate: activeAppointments ? Math.round(noShows / activeAppointments * 1000) / 10 : 0, referencePercentage: 25 };
  if (reportKey === 'overview') return { reportKey, period, available: true, newPatients: patientCount, newPatientTargetPercentage: 40, noShows, appointmentCount: activeAppointments, absenceRate: activeAppointments ? Math.round(noShows / activeAppointments * 1000) / 10 : 0, patientsPerDay: queue.filter((item) => item.status === 'DONE').length, revenueDA, revenueByCategory: rows, completedAppointments: completed };
  return unavailable('Ce rapport n’est pas disponible.');
}

export async function runBuilder(input) {
  const byDimension = input.dimension;
  if (input.measure === 'collections') {
    const report = await getReport('revenue', { from: input.from, to: input.to });
    if (byDimension === 'category') return { ...report, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows: report.rows };
    return { reportKey: 'builder', available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows: [{ [byDimension]: input.from, totalDA: report.revenueDA }] };
  }
  if (input.measure === 'appointments') {
    const report = await getReport('absences', { from: input.from, to: input.to });
    return { reportKey: 'builder', available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows: [{ [byDimension]: input.from, count: report.appointments }] };
  }
  if (input.measure === 'newPatients') {
    const report = await getReport('acquisition', { from: input.from, to: input.to });
    return { reportKey: 'builder', available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows: [{ [byDimension]: input.from, count: report.newPatients }] };
  }
  const report = await getReport('estimates', { from: input.from, to: input.to });
  return { reportKey: 'builder', available: true, measure: input.measure, dimension: byDimension, chartType: input.chartType, rows: [{ [byDimension]: input.from, percentage: report.acceptancePercentage }] };
}
