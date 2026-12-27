import crypto from 'crypto';
import prisma from '../../config/db.js';
import { getIO } from '../../config/socket.js';
import { sendCallbackNotification } from '../../utils/push.util.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

function getTodayDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function appointmentTokenFor(item) {
  const basis = item.appointmentId || item.id;
  return crypto.createHash('sha256').update(`oralia-token:${basis}`).digest('hex').slice(0, 24);
}

/**
 * Stages minimal-data queue state in `oralia_sync_outbox` ONLY when the patient
 * has an active accepted Oralia consent and has a smartphone.
 * Never includes patient names, diagnoses, or financial data.
 */
async function stageSyncOutboxIfConsented(item, patientsAhead, estimatedWaitMins, callFlag) {
  if (!item.patient || item.patient.noSmartphone) return;

  const latestConsent = await prisma.oraliaConsent.findFirst({
    where: { patientId: item.patientId },
    orderBy: { consentedAt: 'desc' },
  });

  if (!latestConsent || !latestConsent.accepted || latestConsent.withdrawnAt) {
    return;
  }

  await prisma.oraliaSyncOutbox.create({
    data: {
      appointmentToken: appointmentTokenFor(item),
      queueItemId: item.id,
      patientsAhead,
      estimatedWaitMins,
      callFlag,
      status: 'PENDING',
    },
  });
}

async function recalcEstimatedTimes() {
  const today = getTodayDate();

  const items = await prisma.waitingQueueItem.findMany({
    where: {
      queueDate: today,
      isArchived: false,
      status: { in: ['WAITING_IN_CLINIC', 'CALLED_BACK', 'STEPPED_OUT'] },
    },
    orderBy: { queuePosition: 'asc' },
    include: {
      patient: { select: { id: true, noSmartphone: true } },
    },
  });

  const baseTime = new Date();
  let cumulativeMinutes = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const estimatedStart = new Date(baseTime.getTime() + cumulativeMinutes * 60_000);
    await prisma.waitingQueueItem.update({
      where: { id: item.id },
      data: { estimatedStartTime: estimatedStart },
    });
    await stageSyncOutboxIfConsented(item, i, cumulativeMinutes, item.status === 'CALLED_BACK');
    cumulativeMinutes += item.estimatedDurationMins;
  }
}

async function emitQueueUpdates() {
  const io = getIO();
  const today = getTodayDate();

  const updatedQueue = await prisma.waitingQueueItem.findMany({
    where: { queueDate: today, isArchived: false },
    orderBy: { queuePosition: 'asc' },
    include: {
      patient: { select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true, isNewPatient: true, noSmartphone: true } },
      appointment: true,
    },
  });

  io.to('clinic_staff').emit('queue:updated', updatedQueue);

  for (const item of updatedQueue) {
    io.to(`patient_${item.patientId}`).emit('queue:my_position_changed', {
      queuePosition: item.queuePosition,
      status: item.status,
      estimatedStartTime: item.estimatedStartTime,
    });
  }
}

export async function getTodayQueue() {
  const today = getTodayDate();

  return prisma.waitingQueueItem.findMany({
    where: { queueDate: today, isArchived: false },
    orderBy: { queuePosition: 'asc' },
    include: {
      patient: { select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true, isNewPatient: true, noSmartphone: true } },
      appointment: true,
    },
  });
}

export async function getMyQueueStatus(patientId) {
  const today = getTodayDate();

  const myItem = await prisma.waitingQueueItem.findFirst({
    where: { queueDate: today, patientId, isArchived: false },
  });

  if (!myItem) {
    return { in_queue: false };
  }

  const patientsBefore = await prisma.waitingQueueItem.count({
    where: {
      queueDate: today,
      isArchived: false,
      status: { in: ['WAITING_IN_CLINIC', 'CALLED_BACK', 'STEPPED_OUT'] },
      queuePosition: { lt: myItem.queuePosition },
    },
  });

  const estimatedWaitMinutes = patientsBefore * myItem.estimatedDurationMins;

  return {
    in_queue: true,
    patients_before_you: patientsBefore,
    estimated_wait_minutes: estimatedWaitMinutes,
    status: myItem.status,
    queuePosition: myItem.queuePosition,
    estimatedStartTime: myItem.estimatedStartTime,
  };
}

export async function checkInPatient(data, actor, ipAddress) {
  const today = getTodayDate();

  const patient = await prisma.patient.findFirst({ where: { id: data.patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  if (data.appointmentId) {
    const appt = await prisma.appointment.findFirst({ where: { id: data.appointmentId, isArchived: false } });
    if (!appt || appt.patientId !== data.patientId) {
      throw httpError('Appointment not found for this patient', 404);
    }
  }

  if (data.isEmergency) {
    return insertEmergency(data, actor, ipAddress);
  }

  const maxItem = await prisma.waitingQueueItem.findFirst({
    where: { queueDate: today },
    orderBy: { queuePosition: 'desc' },
  });
  const nextPosition = maxItem ? maxItem.queuePosition + 1 : 1;

  const item = await prisma.waitingQueueItem.create({
    data: {
      queueDate: today,
      patientId: data.patientId,
      appointmentId: data.appointmentId || null,
      queuePosition: nextPosition,
      isEmergency: false,
      isNewPatientPriority: data.isNewPatientPriority || false,
      estimatedDurationMins: data.estimatedDurationMins || 18,
      status: 'WAITING_IN_CLINIC',
    },
    include: {
      patient: { select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
    },
  });

  if (actor) {
    await writeAuditLog(prisma, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'QUEUE_CHECK_IN',
      objectType: 'WaitingQueueItem',
      objectId: item.id,
      afterJson: { patientId: item.patientId, queuePosition: item.queuePosition },
      ipAddress,
    });
  }

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return item;
}

export async function insertEmergency(data, actor, ipAddress) {
  const today = getTodayDate();

  const patient = await prisma.patient.findFirst({ where: { id: data.patientId, isArchived: false } });
  if (!patient) throw httpError('Patient not found', 404);

  const item = await prisma.$transaction(async (tx) => {
    await tx.waitingQueueItem.updateMany({
      where: { queueDate: today, isArchived: false },
      data: { queuePosition: { increment: 1 } },
    });

    const created = await tx.waitingQueueItem.create({
      data: {
        queueDate: today,
        patientId: data.patientId,
        appointmentId: data.appointmentId || null,
        queuePosition: 1,
        isEmergency: true,
        isNewPatientPriority: data.isNewPatientPriority || false,
        estimatedDurationMins: data.estimatedDurationMins || 18,
        status: 'WAITING_IN_CLINIC',
      },
      include: {
        patient: { select: { id: true, fileNumber: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
      },
    });

    if (actor) {
      await writeAuditLog(tx, {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'QUEUE_EMERGENCY_INSERTED',
        objectType: 'WaitingQueueItem',
        objectId: created.id,
        afterJson: { patientId: created.patientId },
        ipAddress,
      });
    }
    return created;
  });

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return item;
}

export async function reorderQueue(items) {
  await prisma.$transaction(
    items.map((item) =>
      prisma.waitingQueueItem.update({
        where: { id: item.id },
        data: { queuePosition: item.queuePosition },
      })
    )
  );

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return { success: true, reordered: items.length };
}

export async function stepOut(queueItemId, requestingUser) {
  const item = await prisma.waitingQueueItem.findFirst({
    where: { id: queueItemId, isArchived: false },
  });

  if (!item) throw httpError('Queue item not found', 404);

  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== item.patientId) {
    throw httpError('You can only step out of your own queue position', 403);
  }

  const updated = await prisma.waitingQueueItem.update({
    where: { id: queueItemId },
    data: { status: 'STEPPED_OUT' },
  });

  const io = getIO();
  io.to('clinic_staff').emit('queue:updated', await getTodayQueue());
  io.to(`patient_${item.patientId}`).emit('queue:my_position_changed', {
    queuePosition: updated.queuePosition,
    status: updated.status,
  });

  return updated;
}

export async function callbackPatient(queueItemId, actor, ipAddress) {
  const item = await prisma.waitingQueueItem.findFirst({
    where: { id: queueItemId, isArchived: false },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, fcmPushToken: true, noSmartphone: true } },
    },
  });

  if (!item) throw httpError('Queue item not found', 404);

  const updated = await prisma.waitingQueueItem.update({
    where: { id: queueItemId },
    data: {
      status: 'CALLED_BACK',
      calledBackAt: new Date(),
    },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, fcmPushToken: true, noSmartphone: true } },
    },
  });

  await stageSyncOutboxIfConsented(updated, 0, 0, true);

  if (updated.patient.fcmPushToken && !updated.patient.noSmartphone) {
    const patientName = `${updated.patient.firstName} ${updated.patient.surname}`;
    await sendCallbackNotification(updated.patient.fcmPushToken, patientName);
  }

  if (actor) {
    await writeAuditLog(prisma, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'QUEUE_CALLBACK',
      objectType: 'WaitingQueueItem',
      objectId: queueItemId,
      ipAddress,
    });
  }

  const io = getIO();
  io.to(`patient_${updated.patientId}`).emit('queue:callback_alert', {
    message: "Revenez au cabinet ! C'est bientôt votre tour.",
    queueItemId: updated.id,
  });
  io.to('clinic_staff').emit('queue:updated', await getTodayQueue());

  return updated;
}

export async function updateQueueItemStatus(queueItemId, status) {
  const item = await prisma.waitingQueueItem.findFirst({
    where: { id: queueItemId, isArchived: false },
  });

  if (!item) throw httpError('Queue item not found', 404);

  const updateData = { status };
  if (status === 'IN_CHAIR') updateData.enteredChairAt = new Date();
  else if (status === 'DONE') updateData.completedAt = new Date();

  const updated = await prisma.waitingQueueItem.update({
    where: { id: queueItemId },
    data: updateData,
  });

  if (status === 'IN_CHAIR' || status === 'DONE') {
    await recalcEstimatedTimes();
  }

  await emitQueueUpdates();

  return updated;
}
