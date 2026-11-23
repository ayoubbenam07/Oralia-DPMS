import * as sessionsService from './sessions.service.js';

export async function createSession(req, res) {
  try {
    const session = await sessionsService.createSession(req.body, req.user.id);
    res.status(201).json(session);
  } catch (err) {
    console.error('Error creating session:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function getPatientSessions(req, res) {
  try {
    const sessions = await sessionsService.getPatientSessions(req.params.patientId, req.user);
    res.status(200).json(sessions);
  } catch (err) {
    console.error('Error fetching patient sessions:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

