import * as patientsService from './patients.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function searchPatients(req, res) {
  try {
    const result = await patientsService.searchPatients(req.validatedQuery || req.query, req.user);
    return res.status(200).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function findDuplicateCandidates(req, res) {
  try {
    const result = await patientsService.findDuplicateCandidates(req.validatedQuery || req.query);
    return res.status(200).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function createPatient(req, res) {
  try {
    const patient = await patientsService.createPatient(req.body, req.user, req.ip);
    return res.status(201).json(patient);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function updatePatient(req, res) {
  try {
    const patient = await patientsService.updatePatient(req.params.id, req.body, req.user, req.ip);
    return res.status(200).json(patient);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function archivePatient(req, res) {
  try {
    const patient = await patientsService.archivePatient(req.params.id, req.user, req.ip);
    return res.status(200).json(patient);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getPatientById(req, res) {
  try {
    const patient = await patientsService.getPatientById(req.params.id, req.user);
    return res.status(200).json(patient);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function upsertMedicalAlert(req, res) {
  try {
    const alert = await patientsService.upsertMedicalAlert(req.params.id, req.body, req.user, req.ip);
    return res.status(200).json(alert);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getMedicalAlertHistory(req, res) {
  try {
    const history = await patientsService.getMedicalAlertHistory(req.params.id);
    return res.status(200).json(history);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function recordOraliaConsent(req, res) {
  try {
    const consent = await patientsService.recordOraliaConsent(req.params.id, req.body, req.user, req.ip);
    return res.status(201).json(consent);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getOraliaConsents(req, res) {
  try {
    const consents = await patientsService.getOraliaConsents(req.params.id);
    return res.status(200).json(consents);
  } catch (err) {
    return handleError(res, err);
  }
}
