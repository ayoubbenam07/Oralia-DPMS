import crypto from 'crypto';
import prisma from '../../config/db.js';
import { withDbRole, writeAuditLog } from '../../config/dbContext.js';
import { resolvePaymentAmount } from '../../utils/codedNotes.util.js';
import { lockCashSession } from '../cashflow/cash-session-lock.js';
import { httpError } from '../../utils/dental.util.js';

const algeriaDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date());

export async function getPaymentCodes() {
  return prisma.paymentCode.findMany({
    where: { isActive: true },
    orderBy: { amountDa: 'asc' },
  });
}

export async function createPayment(data, actor, idempotencyKey, ipAddress) {
  const {
    patientId,
    treatmentPlanId,
    clinicalSessionId,
    amountPaidDA,
    codedNote,
    paymentMethod = 'CASH',
  } = data;

  if (paymentMethod !== 'CASH') {
    throw httpError('Baridi Mob is not available yet', 400);
  }

  const resolved = await resolvePaymentAmount({ amountPaidDA, codedNote });

  return withDbRole(
    actor.role,
    async (tx) => {
      const paymentDay = algeriaDate();
      await lockCashSession(tx, paymentDay);

      const cashSession = await tx.cashSession.findUnique({
        where: { sessionDate: new Date(`${paymentDay}T00:00:00.000Z`) },
        select: { status: true },
      });
      if (cashSession?.status === 'CLOSED') {
        throw httpError('Cette caisse est déjà clôturée.', 409);
      }

      if (clinicalSessionId) {
        const sessionExists = await tx.$queryRaw`
          SELECT "id", "patientId" FROM "ClinicalSession" WHERE "id" = ${clinicalSessionId} AND "is_archived" = false
        `;
        // Note: RECEPTIONIST cannot SELECT ClinicalSession via RLS, so only verify if role has clinical access
        if (actor.role === 'DENTIST' && (!sessionExists[0] || sessionExists[0].patientId !== patientId)) {
          throw httpError('Clinical session does not belong to specified patient', 400);
        }
      }

      const paymentId = crypto.randomUUID();
      const receiptId = crypto.randomUUID();
      const receiptNumber = `V-${new Date().getFullYear()}-${paymentId.slice(0, 8).toUpperCase()}`;

      try {
        const rows = await tx.$queryRaw`
          SELECT fn_record_payment(
            ${paymentId}::TEXT,
            ${patientId}::TEXT,
            ${treatmentPlanId}::TEXT,
            ${clinicalSessionId || null}::TEXT,
            ${resolved.amountPaidDA}::INTEGER,
            ${resolved.codedNote}::TEXT,
            ${paymentMethod}::"PaymentMethod",
            ${actor.id}::TEXT,
            ${idempotencyKey || null}::TEXT,
            ${receiptId}::TEXT,
            ${receiptNumber}::TEXT
          ) AS result
        `;
        const out = rows[0]?.result;

        if (!out.replayed) {
          await writeAuditLog(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'PAYMENT_CREATED',
            objectType: 'Payment',
            objectId: out.payment.id,
            afterJson: {
              patientId,
              treatmentPlanId,
              amountPaidDA: resolved.amountPaidDA,
              codedNote: resolved.codedNote,
            },
            ipAddress,
          });
        }

        return out;
      } catch (err) {
        const code = err?.meta?.code || err?.code;
        const msg = err?.meta?.message || err?.message || '';
        if (code === 'P0002' || msg.includes('Treatment plan not found')) {
          throw httpError('Treatment plan not found', 404);
        }
        if (msg.includes('does not belong to specified patient')) {
          throw httpError('Treatment plan does not belong to specified patient', 400);
        }
        if (code === 'P0001' || msg.includes('exceed remaining plan balance')) {
          throw httpError('Payment cannot exceed the remaining plan balance', 409);
        }
        if (code === '23505' || msg.includes('Idempotency-Key conflict')) {
          throw httpError('Idempotency-Key was already used for a different payment', 409);
        }
        throw err;
      }
    },
    { userId: actor.id, patientId }
  );
}

export async function getReceipt(paymentId, actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const receipt = await tx.receipt.findUnique({ where: { paymentId } });
      if (!receipt) throw httpError('Receipt not found', 404);
      return receipt;
    },
    { userId: actor.id }
  );
}

export async function getReceiptArchive(search = '', actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const term = search.trim();
      const dateParts = term.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
      const isoDateParts = term.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const requestedDate = dateParts ? `${dateParts[3]}-${dateParts[2]}-${dateParts[1]}` : isoDateParts ? term : null;
      const dateStart = requestedDate ? new Date(`${requestedDate}T00:00:00+01:00`) : null;
      const dateEnd = dateStart ? new Date(dateStart.getTime() + 86400000) : null;

      return tx.receipt.findMany({
        where: term
          ? {
              OR: [
                { number: { contains: term, mode: 'insensitive' } },
                { payment: { patient: { surname: { contains: term, mode: 'insensitive' } } } },
                { payment: { patient: { firstName: { contains: term, mode: 'insensitive' } } } },
                ...(dateStart && dateEnd ? [{ payment: { paymentDate: { gte: dateStart, lt: dateEnd } } }] : []),
              ],
            }
          : undefined,
        orderBy: { issuedAt: 'desc' },
        take: 100,
        include: {
          payment: {
            select: {
              amountPaidDA: true,
              paymentDate: true,
              patient: { select: { surname: true, firstName: true } },
            },
          },
        },
      });
    },
    { userId: actor.id }
  );
}

export async function requestCancellation(paymentId, reason, requestedById, ipAddress) {
  const receipt = await prisma.receipt.findUnique({ where: { paymentId }, select: { id: true } });
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { reversal: { select: { id: true } } },
  });
  if (!payment && !receipt) throw httpError('Payment not found', 404);
  if (payment.reversalOfId) throw httpError('A counter-payment cannot be cancelled through this flow', 409);
  if (payment.reversal) throw httpError('This payment has already been reversed', 409);

  const existing = await prisma.paymentCancellationRequest.findFirst({
    where: { paymentId, status: { in: ['PENDING', 'APPROVED'] } },
  });
  if (existing?.status === 'APPROVED') throw httpError('This payment has already been cancelled', 409);
  if (existing?.status === 'PENDING') throw httpError('A cancellation request is already pending', 409);

  try {
    return await prisma.$transaction(async (tx) => {
      const created = await tx.paymentCancellationRequest.create({
        data: { paymentId, reason: reason.trim(), requestedById },
      });
      await writeAuditLog(tx, {
        actorId: requestedById,
        actorRole: 'RECEPTIONIST',
        action: 'PAYMENT_CANCELLATION_REQUESTED',
        objectType: 'PaymentCancellationRequest',
        objectId: created.id,
        afterJson: { paymentId, reason: reason.trim() },
        ipAddress,
      });
      return created;
    });
  } catch (err) {
    if (err.code === 'P2002') throw httpError('A cancellation request is already pending', 409);
    throw err;
  }
}

export async function getCancellationRequests(actor) {
  return withDbRole(
    actor.role,
    async (tx) =>
      tx.paymentCancellationRequest.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'asc' },
        include: {
          payment: { include: { patient: { select: { surname: true, firstName: true } } } },
          requestedBy: { select: { fullName: true } },
        },
      }),
    { userId: actor.id }
  );
}

export async function reviewCancellation(requestId, { status, reason }, actor, ipAddress) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const request = await tx.paymentCancellationRequest.findUnique({
        where: { id: requestId },
        include: { payment: { include: { reversal: { select: { id: true } } } } },
      });
      if (!request) throw httpError('Cancellation request not found', 404);

      const paymentDay = algeriaDate();
      await lockCashSession(tx, paymentDay);
      const cashSession = await tx.cashSession.findUnique({
        where: { sessionDate: new Date(`${paymentDay}T00:00:00.000Z`) },
        select: { status: true },
      });
      if (status === 'APPROVED' && cashSession?.status === 'CLOSED') {
        throw httpError('Cette caisse est déjà clôturée.', 409);
      }
      if (request.status !== 'PENDING') {
        throw httpError('This cancellation request has already been reviewed', 409);
      }

      if (status === 'APPROVED') {
        if (request.payment.reversalOfId || request.payment.reversal) {
          throw httpError('This payment has already been reversed', 409);
        }
        const priorApproved = await tx.paymentCancellationRequest.findFirst({
          where: { paymentId: request.paymentId, status: 'APPROVED' },
        });
        if (priorApproved) {
          throw httpError('This payment has already been cancelled', 409);
        }
      }

      const now = new Date();
      const claimed = await tx.paymentCancellationRequest.updateMany({
        where: { id: requestId, status: 'PENDING' },
        data: { status, reviewedById: actor.id, reviewedAt: now, reviewReason: reason.trim() },
      });
      if (claimed.count !== 1) {
        throw httpError('This cancellation request has already been reviewed', 409);
      }

      if (status === 'REJECTED') {
        await writeAuditLog(tx, {
          actorId: actor.id,
          actorRole: actor.role,
          action: 'PAYMENT_CANCELLATION_REJECTED',
          objectType: 'PaymentCancellationRequest',
          objectId: requestId,
          afterJson: { reason: reason.trim() },
          ipAddress,
        });
        return tx.paymentCancellationRequest.findUnique({ where: { id: requestId } });
      }

      // Append-only reversal ledger row (DB trigger verifies DENTIST approver & exact negation)
      const reversal = await tx.payment.create({
        data: {
          patientId: request.payment.patientId,
          treatmentPlanId: request.payment.treatmentPlanId,
          amountPaidDA: -request.payment.amountPaidDA,
          paymentMethod: request.payment.paymentMethod,
          codedNote: `Contre-versement: ${request.payment.id}`,
          recordedById: actor.id,
          reversalOfId: request.payment.id,
          reversalReason: reason.trim(),
          requestedById: request.requestedById,
          approvedById: actor.id,
          approvedAt: now,
        },
      });

      const updatedReq = await tx.paymentCancellationRequest.update({
        where: { id: requestId },
        data: { reversalId: reversal.id },
      });

      await writeAuditLog(tx, {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'PAYMENT_REVERSED',
        objectType: 'Payment',
        objectId: reversal.id,
        afterJson: {
          reversesPaymentId: request.payment.id,
          amountPaidDA: reversal.amountPaidDA,
          reversalReason: reason.trim(),
        },
        ipAddress,
      });

      return updatedReq;
    },
    { userId: actor.id }
  );
}

/**
 * Single-patient payment history & derived balance using receptionist-safe DB view & function.
 */
export async function getPatientPayments(patientId, actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const patient = await tx.patient.findFirst({
        where: { id: patientId, isArchived: false },
      });
      if (!patient) throw httpError('Patient not found', 404);

      const balances = await tx.$queryRaw`
        SELECT "treatmentPlanId", "workCategory", "totalPriceDA", "grossPaidDA", "reversedDA", "totalPaidDA", "remainingBalanceDA"
        FROM "v_patient_balance_lookup"
        WHERE "patientId" = ${patientId} AND "isArchived" = false
      `;

      const paymentRows = await tx.$queryRaw`
        SELECT fn_get_patient_payments(${patientId}) AS payments
      `;

      const totalAgreed = balances.reduce((sum, p) => sum + Number(p.totalPriceDA), 0);
      const totalPaid = balances.reduce((sum, p) => sum + Number(p.totalPaidDA), 0);
      const totalRemaining = balances.reduce((sum, p) => sum + Number(p.remainingBalanceDA), 0);

      return {
        patient: {
          id: patient.id,
          fileNumber: patient.fileNumber,
          fullName: `${patient.surname} ${patient.firstName}`,
          telephone: patient.telephone,
        },
        summary: {
          totalAgreedDA: totalAgreed,
          totalPaidDA: totalPaid,
          totalRemainingDA: totalRemaining,
        },
        planBalances: balances.map((b) => ({
          treatmentPlanId: b.treatmentPlanId,
          workCategory: b.workCategory,
          totalPriceDA: Number(b.totalPriceDA),
          totalPaidDA: Number(b.totalPaidDA),
          remainingBalanceDA: Number(b.remainingBalanceDA),
        })),
        payments: paymentRows[0]?.payments || [],
      };
    },
    { userId: actor.id, patientId }
  );
}

export async function getPaymentTotals(period = 'daily', dateStr, actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const localDay = dateStr
        ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(new Date(dateStr))
        : algeriaDate();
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

      const paymentsInRange = await tx.payment.findMany({
        where: { paymentDate: { gte: startDate, lt: endDate } },
        select: { amountPaidDA: true, paymentMethod: true },
      });

      const totalCollectedDA = paymentsInRange.reduce((sum, p) => sum + p.amountPaidDA, 0);
      const paymentCount = paymentsInRange.length;
      const cashTotal = paymentsInRange.filter((p) => p.paymentMethod === 'CASH').reduce((s, p) => s + p.amountPaidDA, 0);
      const baridiMobTotal = paymentsInRange.filter((p) => p.paymentMethod === 'BARIDI_MOB').reduce((s, p) => s + p.amountPaidDA, 0);

      // Derived unpaid balances from v_treatment_plan_balance (never stored remainingBalanceDA)
      const unpaidRows = await tx.$queryRaw`
        SELECT "remainingBalanceDA"
        FROM "v_treatment_plan_balance"
        WHERE "isCompleted" = false AND "isArchived" = false AND "remainingBalanceDA" > 0
      `;

      const clinicWideUnpaidDA = unpaidRows.reduce((sum, r) => sum + Number(r.remainingBalanceDA), 0);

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
          activePlansCount: unpaidRows.length,
        },
      };
    },
    { userId: actor.id }
  );
}

export async function getFinancialVault(actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const localDay = algeriaDate();
      const [year, month] = localDay.split('-').map(Number);
      const start = new Date(`${localDay}T00:00:00+01:00`);
      const nextLocalDay = new Date(`${localDay}T00:00:00Z`);
      nextLocalDay.setUTCDate(nextLocalDay.getUTCDate() + 1);
      const end = new Date(`${nextLocalDay.toISOString().slice(0, 10)}T00:00:00+01:00`);
      const yearStart = new Date(`${year}-01-01T00:00:00+01:00`);

      const [todayPayments, todayCount, monthlyPayments, unpaidAgg] = await Promise.all([
        tx.payment.aggregate({ where: { paymentDate: { gte: start, lt: end } }, _sum: { amountPaidDA: true } }),
        tx.payment.count({ where: { paymentDate: { gte: start, lt: end }, amountPaidDA: { gt: 0 }, reversalOfId: null } }),
        tx.payment.findMany({ where: { paymentDate: { gte: yearStart, lt: end } }, select: { paymentDate: true, amountPaidDA: true } }),
        tx.$queryRaw`
          SELECT COALESCE(SUM("remainingBalanceDA"), 0)::INTEGER AS "totalDA", COUNT(*)::INTEGER AS "planCount"
          FROM "v_treatment_plan_balance"
          WHERE "isArchived" = false AND "remainingBalanceDA" > 0
        `,
      ]);

      const monthly = Array.from({ length: month }, (_, index) => ({ month: index + 1, totalDA: 0 }));
      for (const item of monthlyPayments) {
        const localMonth = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers', month: '2-digit' }).format(item.paymentDate));
        if (monthly[localMonth - 1]) monthly[localMonth - 1].totalDA += item.amountPaidDA;
      }

      return {
        today: { collectedDA: todayPayments._sum.amountPaidDA ?? 0, paymentCount: todayCount },
        unpaid: {
          totalDA: Number(unpaidAgg[0]?.totalDA ?? 0),
          planCount: Number(unpaidAgg[0]?.planCount ?? 0),
        },
        monthly,
      };
    },
    { userId: actor.id }
  );
}

export async function getReceivables(actor) {
  return withDbRole(
    actor.role,
    async (tx) => {
      const plans = await tx.$queryRaw`
        SELECT v."treatmentPlanId" AS id, v."workCategory", v."remainingBalanceDA", tp."startDate",
               p."surname", p."firstName"
        FROM "v_treatment_plan_balance" v
        JOIN "TreatmentPlan" tp ON tp."id" = v."treatmentPlanId"
        JOIN "Patient" p ON p."id" = v."patientId"
        WHERE v."isArchived" = false AND p."is_archived" = false AND v."remainingBalanceDA" > 0
      `;

      const now = new Date();
      const bands = [
        { key: '0–30 j', totalDA: 0, count: 0 },
        { key: '31–60 j', totalDA: 0, count: 0 },
        { key: '61–90 j', totalDA: 0, count: 0 },
        { key: 'Plus de 90 j', totalDA: 0, count: 0 },
      ];

      const rows = plans
        .map((plan) => {
          const remaining = Number(plan.remainingBalanceDA);
          const ageDays = Math.max(0, Math.floor((now.getTime() - new Date(plan.startDate).getTime()) / 86400000));
          const bandIndex = ageDays <= 30 ? 0 : ageDays <= 60 ? 1 : ageDays <= 90 ? 2 : 3;
          bands[bandIndex].totalDA += remaining;
          bands[bandIndex].count += 1;
          return {
            id: plan.id,
            workCategory: plan.workCategory,
            remainingBalanceDA: remaining,
            startDate: plan.startDate,
            patientName: `${plan.surname} ${plan.firstName}`,
            ageDays,
            band: bands[bandIndex].key,
          };
        })
        .sort((a, b) => b.remainingBalanceDA - a.remainingBalanceDA);

      return {
        totalDA: rows.reduce((sum, p) => sum + p.remainingBalanceDA, 0),
        planCount: rows.length,
        bands,
        rows,
      };
    },
    { userId: actor.id }
  );
}
