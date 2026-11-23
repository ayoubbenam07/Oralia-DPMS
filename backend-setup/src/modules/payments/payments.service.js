import prisma from '../../config/db.js';
import { resolvePaymentAmount } from '../../utils/codedNotes.util.js';

export async function createPayment(data, recordedById) {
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
      },
      include: {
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

    // 3. Atomically update TreatmentPlan balances
    const updatedTotalPaid = plan.totalPaidDA + resolved.amountPaidDA;
    const updatedRemaining = Math.max(0, plan.totalPriceDA - updatedTotalPaid);
    const isCompleted = updatedRemaining === 0 && plan.isCompleted;

    const updatedPlan = await tx.treatmentPlan.update({
      where: { id: treatmentPlanId },
      data: {
        totalPaidDA: updatedTotalPaid,
        remainingBalanceDA: updatedRemaining,
        ...(isCompleted ? { isCompleted: true } : {}),
      },
    });

    return {
      payment,
      treatmentPlan: {
        id: updatedPlan.id,
        totalPriceDA: updatedPlan.totalPriceDA,
        totalPaidDA: updatedPlan.totalPaidDA,
        remainingBalanceDA: updatedPlan.remainingBalanceDA,
        isCompleted: updatedPlan.isCompleted,
      },
    };
  });

  return result;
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
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  let startDate;
  let endDate;

  if (period === 'daily') {
    startDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0);
    endDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);
  } else if (period === 'weekly') {
    const day = targetDate.getDay();
    const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1); // Monday
    startDate = new Date(targetDate.setDate(diff));
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === 'monthly') {
    startDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1, 0, 0, 0);
    endDate = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  // Aggregate payments in range
  const paymentsInRange = await prisma.payment.findMany({
    where: {
      paymentDate: {
        gte: startDate,
        lte: endDate,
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

