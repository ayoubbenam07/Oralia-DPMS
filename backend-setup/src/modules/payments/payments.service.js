import prisma from '../../config/db.js';
import { resolvePaymentAmount } from '../../utils/codedNotes.util.js';
import { lockCashSession } from '../cashflow/cash-session-lock.js';

const algeriaDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());

export async function createPayment(data, recordedById, idempotencyKey) {
  const {
    patientId,
    treatmentPlanId,
    clinicalSessionId,
    amountPaidDA,
    codedNote,
    paymentMethod = 'CASH',
  } = data;

  // Resolve amount from codedNote or amountPaidDA
  const resolved = resolvePaymentAmount({ amountPaidDA, codedNote });

  // Use a transaction for atomic ledger update and TreatmentPlan recalculation
  const result = await prisma.$transaction(async (tx) => {
    const paymentDay = algeriaDate();
    await lockCashSession(tx, paymentDay);
    if (idempotencyKey) {
      const prior = await tx.payment.findUnique({ where: { idempotencyKey }, include: { receipt: true } });
      if (prior) {
        if (prior.patientId !== patientId || prior.treatmentPlanId !== treatmentPlanId || prior.amountPaidDA !== resolved.amountPaidDA) {
          const error = new Error('Idempotency-Key was already used for a different payment'); error.statusCode = 409; throw error;
        }
        return { payment: prior, receipt: prior.receipt, replayed: true };
      }
    }
    const cashSession = await tx.cashSession.findUnique({ where: { sessionDate: new Date(`${paymentDay}T00:00:00.000Z`) }, select: { status: true } });
    if (cashSession?.status === 'CLOSED') {
      const error = new Error('Cette caisse est déjà clôturée.'); error.statusCode = 409; throw error;
    }
    // 1. Verify treatment plan
    const plan = await tx.treatmentPlan.findUnique({
      where: { id: treatmentPlanId },
    });

    if (!plan) {
      const error = new Error('Treatment plan not found');
      error.statusCode = 404;
      throw error;
    }

    if (plan.patientId !== patientId) {
      const error = new Error('Treatment plan does not belong to specified patient');
      error.statusCode = 400;
      throw error;
    }

    if (paymentMethod !== 'CASH') {
      const error = new Error('Baridi Mob is not available yet');
      error.statusCode = 400;
      throw error;
    }
    if (resolved.amountPaidDA > plan.remainingBalanceDA) {
      const error = new Error('Payment cannot exceed the remaining plan balance');
      error.statusCode = 409;
      throw error;
    }

    const balanceUpdate = await tx.treatmentPlan.updateMany({
      where: { id: treatmentPlanId, remainingBalanceDA: { gte: resolved.amountPaidDA } },
      data: { totalPaidDA: { increment: resolved.amountPaidDA }, remainingBalanceDA: { decrement: resolved.amountPaidDA } },
    });
    if (balanceUpdate.count !== 1) {
      const error = new Error('The plan balance changed; refresh and try again');
      error.statusCode = 409;
      throw error;
    }

    // 2. Create payment record
    const payment = await tx.payment.create({
      data: {
        patientId,
        treatmentPlanId,
        clinicalSessionId: clinicalSessionId || null,
        amountPaidDA: resolved.amountPaidDA,
        codedNote: resolved.codedNote,
        paymentMethod,
        recordedById,
        idempotencyKey: idempotencyKey || null,
      },
      include: {
        treatmentPlan: { select: { id: true, workCategory: true, remainingBalanceDA: true } },
        patient: {
          select: {
            id: true,
            surname: true,
            firstName: true,
            telephone: true,
          },
        },
        recordedBy: {
          select: {
            id: true,
            fullName: true,
            role: true,
          },
        },
      },
    });

    const updatedPlan = await tx.treatmentPlan.findUnique({ where: { id: treatmentPlanId } });
    const receipt = await tx.receipt.create({
      data: {
        number: `V-${new Date().getFullYear()}-${payment.id.slice(0, 8).toUpperCase()}`,
        paymentId: payment.id,
        snapshot: {
          patientName: `${payment.patient.surname} ${payment.patient.firstName}`,
          planCategory: plan.workCategory,
          amountPaidDA: payment.amountPaidDA,
          paymentMethod: payment.paymentMethod,
          paymentDate: payment.paymentDate.toISOString(),
          remainingBalanceDA: updatedPlan.remainingBalanceDA,
        },
      },
    });
    return {
      payment,
      receipt,
      replayed: false,
      treatmentPlan: {
        id: updatedPlan.id,
        totalPriceDA: updatedPlan.totalPriceDA,
        totalPaidDA: updatedPlan.totalPaidDA,
        remainingBalanceDA: updatedPlan.remainingBalanceDA,
        isCompleted: updatedPlan.isCompleted,
      },
    };
  }).catch(async (originalError) => {
    if (!idempotencyKey) throw originalError;
    const prior = await prisma.payment.findUnique({ where: { idempotencyKey }, include: { receipt: true, treatmentPlan: { select: { id: true, totalPriceDA: true, totalPaidDA: true, remainingBalanceDA: true, isCompleted: true } } } });
    if (!prior) throw originalError;
    if (prior.patientId !== patientId || prior.treatmentPlanId !== treatmentPlanId || prior.amountPaidDA !== resolved.amountPaidDA) throw originalError;
    return { payment: prior, receipt: prior.receipt, replayed: true, treatmentPlan: prior.treatmentPlan };
  });

  return result;
}

export async function getReceipt(paymentId) {
  const receipt = await prisma.receipt.findUnique({ where: { paymentId } });
  if (!receipt) { const error = new Error('Receipt not found'); error.statusCode = 404; throw error; }
  return receipt;
}

export async function getReceiptArchive(search = '') {
  const term = search.trim();
  const dateParts = term.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  const isoDateParts = term.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const requestedDate = dateParts ? `${dateParts[3]}-${dateParts[2]}-${dateParts[1]}` : isoDateParts ? term : null;
  const dateStart = requestedDate ? new Date(`${requestedDate}T00:00:00+01:00`) : null;
  const dateEnd = dateStart ? new Date(dateStart.getTime() + 86400000) : null;
  const rows = await prisma.receipt.findMany({
    where: term ? {
      OR: [
        { number: { contains: term, mode: 'insensitive' } },
        { payment: { patient: { surname: { contains: term, mode: 'insensitive' } } } },
        { payment: { patient: { firstName: { contains: term, mode: 'insensitive' } } } },
        ...(dateStart && dateEnd ? [{ payment: { paymentDate: { gte: dateStart, lt: dateEnd } } }] : []),
      ],
    } : undefined,
    orderBy: { issuedAt: 'desc' },
    take: 100,
    include: { payment: { select: { amountPaidDA: true, paymentDate: true, patient: { select: { surname: true, firstName: true } } } } },
  });
  return rows;
}

export async function requestCancellation(paymentId, reason, requestedById) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { reversal: { select: { id: true } } },
  });
  if (!payment) { const error = new Error('Payment not found'); error.statusCode = 404; throw error; }
  if (payment.reversalOfId) { const error = new Error('A counter-payment cannot be cancelled through this flow'); error.statusCode = 409; throw error; }
  if (payment.reversal) { const error = new Error('This payment has already been reversed'); error.statusCode = 409; throw error; }
  const existing = await prisma.paymentCancellationRequest.findFirst({
    where: { paymentId, status: { in: ['PENDING', 'APPROVED'] } },
  });
  if (existing?.status === 'APPROVED') { const error = new Error('This payment has already been cancelled'); error.statusCode = 409; throw error; }
  if (existing?.status === 'PENDING') { const error = new Error('A cancellation request is already pending'); error.statusCode = 409; throw error; }
  try {
    return await prisma.paymentCancellationRequest.create({ data: { paymentId, reason: reason.trim(), requestedById } });
  } catch (err) {
    if (err.code === 'P2002') { const conflict = new Error('A cancellation request is already pending'); conflict.statusCode = 409; throw conflict; }
    throw err;
  }
}

export async function getCancellationRequests() {
  return prisma.paymentCancellationRequest.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, include: { payment: { include: { patient: { select: { surname: true, firstName: true } } } }, requestedBy: { select: { fullName: true } } } });
}

export async function reviewCancellation(requestId, { status, reason }, reviewedById) {
  return prisma.$transaction(async (tx) => {
    const request = await tx.paymentCancellationRequest.findUnique({
      where: { id: requestId },
      include: { payment: { include: { reversal: { select: { id: true } } } } },
    });
    if (!request) { const error = new Error('Cancellation request not found'); error.statusCode = 404; throw error; }
    const paymentDay = algeriaDate();
    await lockCashSession(tx, paymentDay);
    const cashSession = await tx.cashSession.findUnique({ where: { sessionDate: new Date(`${paymentDay}T00:00:00.000Z`) }, select: { status: true } });
    if (status === 'APPROVED' && cashSession?.status === 'CLOSED') { const error = new Error('Cette caisse est déjà clôturée.'); error.statusCode = 409; throw error; }
    if (request.status !== 'PENDING') { const error = new Error('This cancellation request has already been reviewed'); error.statusCode = 409; throw error; }
    if (status === 'APPROVED') {
      if (request.payment.reversalOfId || request.payment.reversal) {
        const error = new Error('This payment has already been reversed'); error.statusCode = 409; throw error;
      }
      const priorApproved = await tx.paymentCancellationRequest.findFirst({
        where: { paymentId: request.paymentId, status: 'APPROVED' },
      });
      if (priorApproved) {
        const error = new Error('This payment has already been cancelled'); error.statusCode = 409; throw error;
      }
    }
    const claimed = await tx.paymentCancellationRequest.updateMany({ where: { id: requestId, status: 'PENDING' }, data: { status, reviewedById, reviewedAt: new Date(), reviewReason: reason.trim() } });
    if (claimed.count !== 1) { const error = new Error('This cancellation request has already been reviewed'); error.statusCode = 409; throw error; }
    if (status === 'REJECTED') return tx.paymentCancellationRequest.findUnique({ where: { id: requestId } });
    const update = await tx.treatmentPlan.updateMany({ where: { id: request.payment.treatmentPlanId }, data: { totalPaidDA: { decrement: request.payment.amountPaidDA }, remainingBalanceDA: { increment: request.payment.amountPaidDA } } });
    if (update.count !== 1) { const error = new Error('Could not restore the plan balance'); error.statusCode = 409; throw error; }
    const reversal = await tx.payment.create({ data: {
      patientId: request.payment.patientId, treatmentPlanId: request.payment.treatmentPlanId,
      amountPaidDA: -request.payment.amountPaidDA, paymentMethod: request.payment.paymentMethod,
      codedNote: `Contre-versement: ${request.payment.id}`, recordedById: reviewedById, reversalOfId: request.payment.id,
    } });
    return tx.paymentCancellationRequest.update({ where: { id: requestId }, data: { reversalId: reversal.id } });
  });
}

export async function getPatientPayments(patientId) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    const error = new Error('Patient not found');
    error.statusCode = 404;
    throw error;
  }

  const payments = await prisma.payment.findMany({
    where: { patientId },
    orderBy: { paymentDate: 'desc' },
    include: {
      receipt: true,
      reversal: { select: { id: true } },
      cancellationRequests: {
        where: { status: { in: ['PENDING', 'APPROVED'] } },
        select: { id: true, status: true },
      },
      treatmentPlan: {
        select: {
          id: true,
          workCategory: true,
          totalPriceDA: true,
          totalPaidDA: true,
          remainingBalanceDA: true,
        },
      },
      recordedBy: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
  });

  // Calculate totals for patient
  const treatmentPlans = await prisma.treatmentPlan.findMany({
    where: { patientId },
  });

  const totalAgreed = treatmentPlans.reduce((sum, p) => sum + p.totalPriceDA, 0);
  const totalPaid = treatmentPlans.reduce((sum, p) => sum + p.totalPaidDA, 0);
  const totalRemaining = treatmentPlans.reduce((sum, p) => sum + p.remainingBalanceDA, 0);

  return {
    patient: {
      id: patient.id,
      fullName: `${patient.surname} ${patient.firstName}`,
      telephone: patient.telephone,
    },
    summary: {
      totalAgreedDA: totalAgreed,
      totalPaidDA: totalPaid,
      totalRemainingDA: totalRemaining,
    },
    payments,
  };
}

export async function getPaymentTotals(period = 'daily', dateStr) {
  const localDay = dateStr
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date(dateStr))
    : new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());
  const addDays = (day, delta) => {
    const d = new Date(`${day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  };
  let startDay = localDay;
  let endDayExclusive = addDays(localDay, 1);

  if (period === 'weekly') {
    const weekday = new Date(`${localDay}T00:00:00Z`).getUTCDay();
    const diff = weekday === 0 ? -6 : 1 - weekday;
    startDay = addDays(localDay, diff);
    endDayExclusive = addDays(startDay, 7);
  } else if (period === 'monthly') {
    const [year, month] = localDay.split('-').map(Number);
    startDay = `${localDay.slice(0, 7)}-01`;
    const nextMonth = new Date(Date.UTC(year, month, 1));
    endDayExclusive = nextMonth.toISOString().slice(0, 10);
  }

  const startDate = new Date(`${startDay}T00:00:00+01:00`);
  const endDate = new Date(`${endDayExclusive}T00:00:00+01:00`);

  // Aggregate payments in range
  const paymentsInRange = await prisma.payment.findMany({
    where: {
      paymentDate: {
        gte: startDate,
        lt: endDate,
      },
    },
    select: {
      amountPaidDA: true,
      paymentMethod: true,
    },
  });

  const totalCollectedDA = paymentsInRange.reduce((sum, p) => sum + p.amountPaidDA, 0);
  const paymentCount = paymentsInRange.length;

  const cashTotal = paymentsInRange
    .filter((p) => p.paymentMethod === 'CASH')
    .reduce((sum, p) => sum + p.amountPaidDA, 0);

  const baridiMobTotal = paymentsInRange
    .filter((p) => p.paymentMethod === 'BARIDI_MOB')
    .reduce((sum, p) => sum + p.amountPaidDA, 0);

  // Clinic-wide unpaid balances (sum of all incomplete treatment plans)
  const incompletePlans = await prisma.treatmentPlan.findMany({
    where: { isCompleted: false },
    select: {
      remainingBalanceDA: true,
      totalPriceDA: true,
      totalPaidDA: true,
    },
  });

  const clinicWideUnpaidDA = incompletePlans.reduce((sum, p) => sum + p.remainingBalanceDA, 0);

  return {
    period,
    range: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    },
    totals: {
      totalCollectedDA,
      cashTotalDA: cashTotal,
      baridiMobTotalDA: baridiMobTotal,
      paymentCount,
      clinicWideUnpaidDA,
      activePlansCount: incompletePlans.length,
    },
  };
}

export async function getFinancialVault() {
  const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());
  const [year, month] = localDay.split('-').map(Number);
  const start = new Date(`${localDay}T00:00:00+01:00`);
  const nextLocalDay = new Date(`${localDay}T00:00:00Z`);
  nextLocalDay.setUTCDate(nextLocalDay.getUTCDate() + 1);
  const end = new Date(`${nextLocalDay.toISOString().slice(0, 10)}T00:00:00+01:00`);
  const yearStart = new Date(`${year}-01-01T00:00:00+01:00`);
  const [todayPayments, todayCount, monthlyPayments, unpaidPlans] = await Promise.all([
    prisma.payment.aggregate({ where: { paymentDate: { gte: start, lt: end } }, _sum: { amountPaidDA: true } }),
    prisma.payment.count({ where: { paymentDate: { gte: start, lt: end }, amountPaidDA: { gt: 0 }, reversalOfId: null } }),
    prisma.payment.findMany({ where: { paymentDate: { gte: yearStart, lt: end } }, select: { paymentDate: true, amountPaidDA: true } }),
    prisma.treatmentPlan.aggregate({ where: { remainingBalanceDA: { gt: 0 } }, _sum: { remainingBalanceDA: true }, _count: { id: true } }),
  ]);
  const monthly = Array.from({ length: month }, (_, index) => ({ month: index + 1, totalDA: 0 }));
  for (const item of monthlyPayments) {
    const localMonth = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', month: '2-digit' }).format(item.paymentDate));
    if (monthly[localMonth - 1]) monthly[localMonth - 1].totalDA += item.amountPaidDA;
  }
  const todayCashDA = todayPayments._sum.amountPaidDA ?? 0;
  return {
    today: { collectedDA: todayCashDA, paymentCount: todayCount },
    unpaid: { totalDA: unpaidPlans._sum.remainingBalanceDA ?? 0, planCount: unpaidPlans._count.id },
    monthly,
  };
}

export async function getReceivables() {
  const plans = await prisma.treatmentPlan.findMany({
    where: { remainingBalanceDA: { gt: 0 } },
    select: { id: true, workCategory: true, remainingBalanceDA: true, startDate: true, patient: { select: { surname: true, firstName: true } } },
  });
  const now = new Date();
  const bands = [
    { key: '0–30 j', totalDA: 0, count: 0 },
    { key: '31–60 j', totalDA: 0, count: 0 },
    { key: '61–90 j', totalDA: 0, count: 0 },
    { key: 'Plus de 90 j', totalDA: 0, count: 0 },
  ];
  const rows = plans.map((plan) => {
    const ageDays = Math.max(0, Math.floor((now.getTime() - plan.startDate.getTime()) / 86400000));
    const bandIndex = ageDays <= 30 ? 0 : ageDays <= 60 ? 1 : ageDays <= 90 ? 2 : 3;
    bands[bandIndex].totalDA += plan.remainingBalanceDA;
    bands[bandIndex].count += 1;
    return { ...plan, patientName: `${plan.patient.surname} ${plan.patient.firstName}`, ageDays, band: bands[bandIndex].key };
  }).sort((a, b) => b.remainingBalanceDA - a.remainingBalanceDA);
  return { totalDA: plans.reduce((sum, plan) => sum + plan.remainingBalanceDA, 0), planCount: plans.length, bands, rows };
}

