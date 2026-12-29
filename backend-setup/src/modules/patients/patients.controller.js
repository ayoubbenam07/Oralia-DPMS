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

export async function updateAnamnesis(req, res) {
  try {
    const alert = await patientsService.updateAnamnesis(
      req.params.id,
      req.body,
      req.user.id,
      req.user.fullName
    );
    res.status(200).json(alert);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function upsertToothRecord(req, res) {
  try {
    const tooth = await patientsService.upsertToothRecord(
      req.params.id,
      req.params.fdi,
      req.body
    );
    res.status(200).json(tooth);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function upsertPerioSites(req, res) {
  try {
    const sites = await patientsService.upsertPerioSites(req.params.id, req.body.sites);
    res.status(200).json(sites);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function addClinicalHistory(req, res) {
  try {
    const entry = await patientsService.addClinicalHistory(
      req.params.id,
      req.body,
      req.user.id
    );
    res.status(201).json(entry);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function addImagingItem(req, res) {
  try {
    const item = await patientsService.addImagingItem(
      req.params.id,
      req.body,
      req.user.fullName
    );
    res.status(201).json(item);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function addDocument(req, res) {
  try {
    const doc = await patientsService.addDocument(req.params.id, req.body, req.user.fullName);
    res.status(201).json(doc);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function addCommunication(req, res) {
  try {
    const comm = await patientsService.addCommunication(
      req.params.id,
      req.body,
      req.user.fullName
    );
    res.status(201).json(comm);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function upsertNoteTask(req, res) {
  try {
    const item = await patientsService.upsertNoteTask(
      req.params.id,
      req.body,
      req.user.fullName
    );
    res.status(200).json(item);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function addFamilyLink(req, res) {
  try {
    const link = await patientsService.addFamilyLink(req.params.id, req.body);
    res.status(201).json(link);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function updatePatientStatus(req, res) {
  try {
    const patient = await patientsService.updatePatientStatus(req.params.id, req.body.status);
    res.status(200).json(patient);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function listDuplicateCandidates(_req, res) {
  try {
    const pairs = await patientsService.listDuplicateCandidates();
    res.status(200).json(pairs);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function mergePatients(req, res) {
  try {
    const merged = await patientsService.mergePatients(req.body);
    res.status(200).json(merged);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function importPaperRecords(req, res) {
  try {
    const created = await patientsService.importPaperRecords(
      req.body.rows,
      req.user.fullName
    );
    res.status(201).json(created);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
