import * as sessionsService from './sessions.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function createSession(req, res) {
  try {
    const session = await sessionsService.createSession(req.body, req.user, req.ip);
    return res.status(201).json(session);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getPatientSessions(req, res) {
  try {
    const sessions = await sessionsService.getPatientSessions(req.params.patientId, req.user);
    return res.status(200).json(sessions);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function archiveSession(req, res) {
  try {
    const session = await sessionsService.archiveSession(req.params.id, req.user, req.ip);
    return res.status(200).json(session);
  } catch (err) {
    return handleError(res, err);
  }
}
