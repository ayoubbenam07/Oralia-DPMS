import prisma from '../../config/db.js';
import { withDbRole } from '../../config/dbContext.js';

export async function getDailySummary(dateStr, requestingUser) {
  const targetDate = dateStr ? new Date(`${dateStr}T00:00:00.000Z`) : new Date();
  const dayStr = targetDate.toISOString().slice(0, 10);
  const startOfDay = new Date(`${dayStr}T00:00:00.000Z`);
  const nextDay = new Date(startOfDay);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const appointments = await prisma.appointment.findMany({
    where: {
      isArchived: false,
      appointmentDate: { gte: startOfDay, lt: nextDay },
    },
  });

  const totalBooked = appointments.length;
  const noShowCount = appointments.filter((a) => a.status === 'NO_SHOW').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const cancelledCount = appointments.filter((a) => a.status === 'CANCELLED').length;
  const activeAppointments = totalBooked - cancelledCount;

  const noShowRate = activeAppointments > 0 ? Math.round((noShowCount / activeAppointments) * 1000) / 10 : 0;
  const newPatientSlots = appointments.filter((a) => a.isNewPatientSlot && a.status !== 'CANCELLED').length;
  const existingPatientSlots = activeAppointments - newPatientSlots;
  const newPatientPercentage = activeAppointments > 0 ? Math.round((newPatientSlots / activeAppointments) * 1000) / 10 : 0;

  const queueItems = await prisma.waitingQueueItem.findMany({
    where: {
      isArchived: false,
      queueDate: { gte: startOfDay, lt: nextDay },
    },
  });

  const totalPatientsSeen = queueItems.filter((q) => q.status === 'DONE').length;
  const emergenciesHandled = queueItems.filter((q) => q.isEmergency).length;
  const callbacksCount = queueItems.filter((q) => q.calledBackAt !== null).length;
  const estimatedTimeGainedMins = callbacksCount * 18;

  const summary = {
    date: dayStr,
    appointments: {
      totalBooked,
      completed: completedCount,
      noShow: noShowCount,
      cancelled: cancelledCount,
      noShowRatePercentage: noShowRate,
      noShowBaselinePercentage: 25,
      performanceVsBaseline: noShowRate <= 25 ? 'POSITIVE' : 'ATTENTION_NEEDED',
    },
    quotas: {
      newPatientSlots,
      existingPatientSlots,
      newPatientSharePercentage: newPatientPercentage,
      targetPercentage: 40,
      targetReached: newPatientPercentage >= 40,
    },
    queue: {
      totalQueued: queueItems.length,
      patientsCompleted: totalPatientsSeen,
      emergenciesHandled,
      callbacksTriggered: callbacksCount,
      estimatedTimeGainedMinutes: estimatedTimeGainedMins,
    },
  };

  if (requestingUser?.role === 'DENTIST' && requestingUser?.canViewTotals !== false) {
    const payments = await withDbRole('DENTIST', (tx) =>
      tx.payment.findMany({
        where: { paymentDate: { gte: new Date(`${dayStr}T00:00:00+01:00`), lt: new Date(`${nextDay.toISOString().slice(0, 10)}T00:00:00+01:00`) } },
        select: { amountPaidDA: true },
      })
    );
    const totalRevenueTodayDA = payments.reduce((sum, p) => sum + p.amountPaidDA, 0);
    summary.financials = {
      totalRevenueTodayDA,
      transactionsCount: payments.length,
    };
  }

  return summary;
}
