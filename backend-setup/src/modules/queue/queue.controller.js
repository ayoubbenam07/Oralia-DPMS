import * as queueService from './queue.service.js';

/**
 * GET /today — Get the full queue for today (staff view).
 */
export async function getTodayQueue(req, res) {
  try {
    const queue = await queueService.getTodayQueue();
    res.status(200).json(queue);
  } catch (err) {
    console.error('Error fetching today queue:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * GET /my-status — Get the patient's own queue status (privacy-filtered).
 */
export async function getMyQueueStatus(req, res) {
  try {
    const result = await queueService.getMyQueueStatus(req.patientId);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error fetching patient queue status:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /check-in — Check in a patient to the live queue.
 */
export async function checkInPatient(req, res) {
  try {
    const item = await queueService.checkInPatient(req.body);
    res.status(201).json(item);
  } catch (err) {
    console.error('Error checking in patient:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /emergency — Insert an emergency patient at position 1.
 */
export async function insertEmergency(req, res) {
  try {
    const item = await queueService.insertEmergency(req.body);
    res.status(201).json(item);
  } catch (err) {
    console.error('Error inserting emergency:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /reorder — Reorder queue items (drag-and-drop).
 */
export async function reorderQueue(req, res) {
  try {
    const result = await queueService.reorderQueue(req.body.items);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error reordering queue:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id/step-out — Mark a queue item as STEPPED_OUT.
 */
export async function stepOut(req, res) {
  try {
    const item = await queueService.stepOut(req.params.id, req.user);
    res.status(200).json(item);
  } catch (err) {
    console.error('Error stepping out:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /:id/callback — Call back a stepped-out patient.
 */
export async function callbackPatient(req, res) {
  try {
    const item = await queueService.callbackPatient(req.params.id);
    res.status(200).json(item);
  } catch (err) {
    console.error('Error calling back patient:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id/status — Update a queue item's status.
 */
export async function updateQueueItemStatus(req, res) {
  try {
    const item = await queueService.updateQueueItemStatus(req.params.id, req.body.status);
    res.status(200).json(item);
  } catch (err) {
    console.error('Error updating queue item status:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
