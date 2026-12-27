import * as queueService from './queue.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function getTodayQueue(req, res) {
  try {
    return res.status(200).json(await queueService.getTodayQueue());
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getMyQueueStatus(req, res) {
  try {
    return res.status(200).json(await queueService.getMyQueueStatus(req.patientId));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function checkInPatient(req, res) {
  try {
    return res.status(201).json(await queueService.checkInPatient(req.body, req.user, req.ip));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function insertEmergency(req, res) {
  try {
    return res.status(201).json(await queueService.insertEmergency(req.body, req.user, req.ip));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function reorderQueue(req, res) {
  try {
    return res.status(200).json(await queueService.reorderQueue(req.body.items));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function stepOut(req, res) {
  try {
    return res.status(200).json(await queueService.stepOut(req.params.id, req.user));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function callbackPatient(req, res) {
  try {
    return res.status(200).json(await queueService.callbackPatient(req.params.id, req.user, req.ip));
  } catch (err) {
    return handleError(res, err);
  }
}

export async function updateQueueItemStatus(req, res) {
  try {
    return res.status(200).json(await queueService.updateQueueItemStatus(req.params.id, req.body.status));
  } catch (err) {
    return handleError(res, err);
  }
}
