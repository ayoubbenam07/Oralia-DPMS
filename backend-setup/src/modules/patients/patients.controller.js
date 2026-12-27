import * as patientsService from './patients.service.js';

/**
 * GET / — Search patients with filters and pagination.
 */
export async function searchPatients(req, res) {
  try {
    const result = await patientsService.searchPatients(req.query);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error searching patients:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST / — Create a new patient.
 */
export async function createPatient(req, res) {
  try {
    const patient = await patientsService.createPatient(req.body);
    res.status(201).json(patient);
  } catch (err) {
    console.error('Error creating patient:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * GET /:id — Get full patient profile by ID.
 */
export async function getPatientById(req, res) {
  try {
    const patient = await patientsService.getPatientById(req.params.id, req.user);
    res.status(200).json(patient);
  } catch (err) {
    console.error('Error fetching patient:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PUT /:id/medical-alert — Upsert medical alert for a patient.
 */
export async function upsertMedicalAlert(req, res) {
  try {
    const alert = await patientsService.upsertMedicalAlert(
      req.params.id,
      req.body,
      req.user.id,
    );
    res.status(200).json(alert);
  } catch (err) {
    console.error('Error upserting medical alert:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
