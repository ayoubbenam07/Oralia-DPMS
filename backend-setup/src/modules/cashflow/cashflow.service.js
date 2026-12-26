import prisma from '../../config/db.js';
import { lockCashSession } from './cash-session-lock.js';

const LOCAL_OFFSET = '+01:00';
const algeriaDate = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Algiers' }).format(date);
const dayStart = (day) => new Date(`${day}T00:00:00${LOCAL_OFFSET}`);
const nextDay = (day) => {
  const value = new Date(`${day}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
};
const dbDate = (day) => new Date(`${day}T00:00:00.000Z`);
const error = (message, statusCode) => Object.assign(new Error(message), { statusCode });

async function calculateCash(day) {
  const start = dayStart(day);
  const end = dayStart(nextDay(day));
  const session = await prisma.cashSession.findUnique({ where: { sessionDate: dbDate(day) } });
  const [payments, expenses] = await Promise.all([
    prisma.payment.aggregate({ where: { paymentMethod: 'CASH', paymentDate: { gte: start, lt: end } }, _sum: { amountPaidDA: true } }),
    prisma.expense.aggregate({ where: { occurrenceDate: dbDate(day), isVoided: false }, _sum: { amountDA: true } }),
  ]);
  const expectedAmountDA = (session?.openingFloatDA ?? 0) + (payments._sum.amountPaidDA ?? 0) - (expenses._sum.amountDA ?? 0);
  return { session, expectedAmountDA };
}

export async function submitCashCount(sessionDate, countedAmountDA, staffId) {
  if (sessionDate > algeriaDate()) throw error('La déclaration ne peut pas être datée dans le futur.', 400);
  const day = dbDate(sessionDate);
  const session = await prisma.$transaction(async (tx) => {
    await lockCashSession(tx, sessionDate);
    const current = await tx.cashSession.findUnique({ where: { sessionDate: day }, select: { id: true, status: true } });
    if (current?.status === 'CLOSED') throw error('Cette caisse est déjà clôturée.', 409);
    if (!current) {
      return tx.cashSession.create({
        data: { sessionDate: day, countedAmountDA, declaredById: staffId, declaredAt: new Date() },
        select: { id: true, sessionDate: true, status: true, declaredAt: true },
      });
    }
    const updated = await tx.cashSession.updateMany({
      where: { id: current.id, status: 'OPEN' },
      data: { countedAmountDA, declaredById: staffId, declaredAt: new Date() },
    });
    if (updated.count !== 1) throw error('Cette caisse est déjà clôturée.', 409);
    return tx.cashSession.findUnique({
      where: { id: current.id },
      select: { id: true, sessionDate: true, status: true, declaredAt: true },
    });
  });
  return { received: true, sessionDate: session.sessionDate, declaredAt: session.declaredAt };
}

export async function getCashClose(sessionDate) {
  const { session, expectedAmountDA } = await calculateCash(sessionDate);
  return {
    sessionDate,
    expectedAmountDA,
    countedAmountDA: session?.countedAmountDA ?? null,
    varianceDA: session?.countedAmountDA == null ? null : session.countedAmountDA - expectedAmountDA,
    status: session?.status ?? 'OPEN',
  };
}

export async function closeCash(sessionDate, staffId) {
  return prisma.$transaction(async (tx) => {
    await lockCashSession(tx, sessionDate);
    const day = dbDate(sessionDate);
    const session = await tx.cashSession.findUnique({ where: { sessionDate: day } });
    if (!session?.countedAmountDA && session?.countedAmountDA !== 0) throw error('Une déclaration de montant compté est requise avant la clôture.', 409);
    if (session.status === 'CLOSED') throw error('Cette caisse est déjà clôturée.', 409);
    const start = dayStart(sessionDate);
    const end = dayStart(nextDay(sessionDate));
    const [payments, expenses] = await Promise.all([
      tx.payment.aggregate({ where: { paymentMethod: 'CASH', paymentDate: { gte: start, lt: end } }, _sum: { amountPaidDA: true } }),
      tx.expense.aggregate({ where: { occurrenceDate: day, isVoided: false }, _sum: { amountDA: true } }),
    ]);
    const expectedAmountDA = session.openingFloatDA + (payments._sum.amountPaidDA ?? 0) - (expenses._sum.amountDA ?? 0);
    const varianceDA = session.countedAmountDA - expectedAmountDA;
    const closed = await tx.cashSession.updateMany({
      where: { id: session.id, status: 'OPEN', countedAmountDA: session.countedAmountDA },
      data: { expectedAmountDA, varianceDA, status: 'CLOSED', closedById: staffId, closedAt: new Date() },
    });
    if (closed.count !== 1) throw error('La caisse a été modifiée pendant la clôture. Réessayez.', 409);
    return tx.cashSession.findUnique({ where: { id: session.id } });
  });
}

export async function getExpenses(month) {
  const selectedMonth = month || algeriaDate().slice(0, 7);
  const from = dbDate(`${selectedMonth}-01`);
  const nextMonth = new Date(`${selectedMonth}-01T00:00:00Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const to = nextMonth;
  const where = { occurrenceDate: { gte: from, lt: to }, isVoided: false };
  const [rows, categories, total] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: [{ occurrenceDate: 'desc' }, { createdAt: 'desc' }], take: 20, select: { id: true, amountDA: true, category: true, description: true, occurrenceDate: true, payee: true } }),
    prisma.expense.groupBy({ by: ['category'], where, _sum: { amountDA: true } }),
    prisma.expense.aggregate({ where, _sum: { amountDA: true } }),
  ]);
  return { month: selectedMonth, totalDA: total._sum.amountDA ?? 0, categories: categories.map((item) => ({ category: item.category, totalDA: item._sum.amountDA ?? 0 })), expenses: rows };
}

export async function getProfitability(month) {
  const selectedMonth = month || algeriaDate().slice(0, 7);
  const startDay = `${selectedMonth}-01`;
  const paymentStart = dayStart(startDay);
  const nextMonth = new Date(`${selectedMonth}-01T00:00:00Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const paymentEnd = dayStart(nextMonth.toISOString().slice(0, 10));
  const [payments, expenses] = await Promise.all([
    prisma.payment.aggregate({ where: { paymentDate: { gte: paymentStart, lt: paymentEnd } }, _sum: { amountPaidDA: true } }),
    prisma.expense.aggregate({ where: { occurrenceDate: { gte: dbDate(startDay), lt: nextMonth }, isVoided: false }, _sum: { amountDA: true } }),
  ]);
  const revenueDA = payments._sum.amountPaidDA ?? 0;
  const expensesDA = expenses._sum.amountDA ?? 0;
  return { month: selectedMonth, revenueDA, expensesDA, resultDA: revenueDA - expensesDA };
}

export async function getClinicActs() {
  const todayDate = dbDate(algeriaDate());
  return prisma.clinicAct.findMany({
    where: { effectiveFrom: { lte: todayDate }, OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: todayDate } }] },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, category: true, tariffDA: true, durationMins: true, sessionCount: true },
  });
}

export async function addExpense(data, staffId) {
  return prisma.$transaction(async (tx) => {
    await lockCashSession(tx, data.occurrenceDate);
    const session = await tx.cashSession.findUnique({ where: { sessionDate: dbDate(data.occurrenceDate) }, select: { id: true, status: true } });
    if (session?.status === 'CLOSED') throw error('Les dépenses d’une caisse clôturée ne peuvent pas être modifiées.', 409);
    return tx.expense.create({ data: { ...data, occurrenceDate: dbDate(data.occurrenceDate), recordedById: staffId, cashSessionId: session?.id ?? null } });
  });
}

export async function voidExpense(id, staffId) {
  const initial = await prisma.expense.findUnique({ where: { id }, select: { occurrenceDate: true } });
  if (!initial) throw error('Dépense introuvable.', 404);
  const occurrenceDay = initial.occurrenceDate.toISOString().slice(0, 10);
  return prisma.$transaction(async (tx) => {
    await lockCashSession(tx, occurrenceDay);
    const expense = await tx.expense.findUnique({ where: { id } });
    if (!expense) throw error('Dépense introuvable.', 404);
    const session = await tx.cashSession.findUnique({ where: { sessionDate: dbDate(occurrenceDay) }, select: { status: true } });
    if (session?.status === 'CLOSED') throw error('Une dépense d’une caisse clôturée ne peut pas être corrigée ici.', 409);
    if (expense.isVoided) throw error('Cette dépense est déjà annulée.', 409);
    const updated = await tx.expense.updateMany({
      where: { id, isVoided: false },
      data: { isVoided: true, voidedAt: new Date(), voidedById: staffId },
    });
    if (updated.count !== 1) throw error('Cette dépense est déjà annulée.', 409);
    return tx.expense.findUnique({ where: { id } });
  });
}
