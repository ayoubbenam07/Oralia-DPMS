import prisma from '../../config/db.js';
import { getIO } from '../../config/socket.js';
import { sendCallbackNotification } from '../../utils/push.util.js';

// ─── Helpers ────────────────────────────────────────────────

/**
 * Returns the start-of-day Date for today (UTC, date-only).
 */
function getTodayDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * Recalculates estimatedStartTime for every WAITING / CALLED_BACK item today,
 * based on cumulative estimatedDurationMins from position 1 upward.
 */
async function recalcEstimatedTimes() {
  const today = getTodayDate();

  const items = await prisma.waitingQueueItem.findMany({
    where: {
      queueDate: today,
      status: { in: ['WAITING_IN_CLINIC', 'CALLED_BACK', 'STEPPED_OUT'] },
    },
    orderBy: { queuePosition: 'asc' },
  });

  const baseTime = new Date();
  let cumulativeMinutes = 0;

  for (const item of items) {
    const estimatedStart = new Date(baseTime.getTime() + cumulativeMinutes * 60_000);
    await prisma.waitingQueueItem.update({
      where: { id: item.id },
      data: { estimatedStartTime: estimatedStart },
    });
    cumulativeMinutes += item.estimatedDurationMins;
  }
}

/**
 * Emits socket events after queue changes.
 */
async function emitQueueUpdates() {
  const io = getIO();
  const today = getTodayDate();

  const updatedQueue = await prisma.waitingQueueItem.findMany({
    where: { queueDate: today },
    orderBy: { queuePosition: 'asc' },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
      appointment: true,
    },
  });

  // Notify all staff screens
  io.to('clinic_staff').emit('queue:updated', updatedQueue);

  // Notify each patient of their position change
  for (const item of updatedQueue) {
    io.to(`patient_${item.patientId}`).emit('queue:my_position_changed', {
      queuePosition: item.queuePosition,
      status: item.status,
      estimatedStartTime: item.estimatedStartTime,
    });
  }
}

// ─── Service Functions ──────────────────────────────────────

/**
 * 1. Get the full queue for today (staff view).
 */
export async function getTodayQueue() {
  const today = getTodayDate();

  return prisma.waitingQueueItem.findMany({
    where: { queueDate: today },
    orderBy: { queuePosition: 'asc' },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
      appointment: true,
    },
  });
}

/**
 * 2. Get a patient's own queue status (privacy-filtered).
 */
export async function getMyQueueStatus(patientId) {
  const today = getTodayDate();

  const myItem = await prisma.waitingQueueItem.findFirst({
    where: { queueDate: today, patientId },
  });

  if (!myItem) {
    return { in_queue: false };
  }

  // Count patients ahead who are still waiting or called back
  const patientsBefore = await prisma.waitingQueueItem.count({
    where: {
      queueDate: today,
      status: { in: ['WAITING_IN_CLINIC', 'CALLED_BACK'] },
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

/**
 * 3. Check in a patient to the live queue.
 */
export async function checkInPatient(data) {
  const today = getTodayDate();

  if (data.isEmergency) {
    return insertEmergency(data);
  }

  // Get the next position (max + 1)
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
      patient: { select: { id: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
    },
  });

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return item;
}

/**
 * 4. Insert an emergency patient at position 1, shifting everyone else down.
 */
export async function insertEmergency(data) {
  const today = getTodayDate();

  // Shift all existing waiting items down by 1 position
  await prisma.waitingQueueItem.updateMany({
    where: { queueDate: today },
    data: { queuePosition: { increment: 1 } },
  });

  const item = await prisma.waitingQueueItem.create({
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
      patient: { select: { id: true, surname: true, firstName: true, telephone: true, isNewPatient: true } },
    },
  });

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return item;
}

/**
 * 5. Reorder queue items (drag-and-drop by receptionist/dentist).
 */
export async function reorderQueue(items) {
  await prisma.$transaction(
    items.map((item) =>
      prisma.waitingQueueItem.update({
        where: { id: item.id },
        data: { queuePosition: item.queuePosition },
      }),
    ),
  );

  await recalcEstimatedTimes();
  await emitQueueUpdates();

  return { success: true, reordered: items.length };
}

/**
 * 6. Mark a queue item as STEPPED_OUT.
 * If the requesting user is a patient, verify they own the item.
 */
export async function stepOut(queueItemId, requestingUser) {
  const item = await prisma.waitingQueueItem.findUnique({
    where: { id: queueItemId },
  });

  if (!item) {
    const error = new Error('Queue item not found');
    error.statusCode = 404;
    throw error;
  }

  // If the user is a patient, they can only step out of their own item
  if (requestingUser.tokenType === 'patient' && requestingUser.patientId !== item.patientId) {
    const error = new Error('You can only step out of your own queue position');
    error.statusCode = 403;
    throw error;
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

/**
 * 7. Call back a stepped-out patient (receptionist/dentist).
 * Sends push notification and socket alert.
 */
export async function callbackPatient(queueItemId) {
  const item = await prisma.waitingQueueItem.findUnique({
    where: { id: queueItemId },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, fcmPushToken: true } },
    },
  });

  if (!item) {
    const error = new Error('Queue item not found');
    error.statusCode = 404;
    throw error;
  }

  const updated = await prisma.waitingQueueItem.update({
    where: { id: queueItemId },
    data: {
      status: 'CALLED_BACK',
      calledBackAt: new Date(),
    },
    include: {
      patient: { select: { id: true, surname: true, firstName: true, fcmPushToken: true } },
    },
  });

  // Send FCM push notification if patient has a token
  if (updated.patient.fcmPushToken) {
    const patientName = `${updated.patient.firstName} ${updated.patient.surname}`;
    await sendCallbackNotification(updated.patient.fcmPushToken, patientName);
  }

  // Emit socket alert to patient room
  const io = getIO();
  io.to(`patient_${updated.patientId}`).emit('queue:callback_alert', {
    message: 'Revenez au cabinet ! C\'est bientôt votre tour.',
    queueItemId: updated.id,
  });
  io.to('clinic_staff').emit('queue:updated', await getTodayQueue());

  return updated;
}

/**
 * 8. Update a queue item's status (IN_CHAIR, DONE, etc.).
 * Sets timestamps and recalculates positions when needed.
 */
export async function updateQueueItemStatus(queueItemId, status) {
  const item = await prisma.waitingQueueItem.findUnique({
    where: { id: queueItemId },
  });

  if (!item) {
    const error = new Error('Queue item not found');
    error.statusCode = 404;
    throw error;
  }

  const updateData = { status };

  if (status === 'IN_CHAIR') {
    updateData.enteredChairAt = new Date();
  } else if (status === 'DONE') {
    updateData.completedAt = new Date();
  }

  const updated = await prisma.waitingQueueItem.update({
    where: { id: queueItemId },
    data: updateData,
  });

  // Recalculate positions for patients behind when IN_CHAIR or DONE
  if (status === 'IN_CHAIR' || status === 'DONE') {
    await recalcEstimatedTimes();
  }

  await emitQueueUpdates();

  return updated;
}
