import prisma from '../../config/db.js';

export async function getDailySummary(dateStr, userRole) {
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0);
  const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

  // 1. Fetch appointments for target date
  const appointments = await prisma.appointment.findMany({
    where: {
      appointmentDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
  });

  const totalBooked = appointments.length;
  const noShowCount = appointments.filter((a) => a.status === 'NO_SHOW').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const cancelledCount = appointments.filter((a) => a.status === 'CANCELLED').length;
  const activeAppointments = totalBooked - cancelledCount;

  // C10: No-show rate (%) vs ~25% baseline
  const noShowRate = activeAppointments > 0
    ? Math.round((noShowCount / activeAppointments) * 100 * 10) / 10
    : 0;

  // C7: New Patient Share vs 40% target
  const newPatientSlots = appointments.filter(
    (a) => a.isNewPatientSlot && a.status !== 'CANCELLED'
  ).length;

  const existingPatientSlots = activeAppointments - newPatientSlots;

  const newPatientPercentage = activeAppointments > 0
    ? Math.round((newPatientSlots / activeAppointments) * 100 * 10) / 10
    : 0;

  // 2. Queue metrics for today
  const queueItems = await prisma.waitingQueueItem.findMany({
    where: {
      queueDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
  });

  const totalPatientsSeen = queueItems.filter((q) => q.status === 'DONE').length;
  const emergenciesHandled = queueItems.filter((q) => q.isEmergency).length;

  // Estimated time gained from stepped out live tracking (avg 15-20 min saved per callback)
  const callbacksCount = queueItems.filter((q) => q.calledBackAt !== null).length;
  const estimatedTimeGainedMins = callbacksCount * 18;

  const summary = {
    date: startOfDay.toISOString().split('T')[0],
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

  // C1: Strict Privacy / RBAC — Financial summaries included ONLY for DENTIST
  if (userRole === 'DENTIST') {
    const payments = await prisma.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      select: { amountPaidDA: true },
    });

    const totalRevenueTodayDA = payments.reduce((sum, p) => sum + p.amountPaidDA, 0);

    summary.financials = {
      totalRevenueTodayDA,
      transactionsCount: payments.length,
    };
  }

  return summary;
}

