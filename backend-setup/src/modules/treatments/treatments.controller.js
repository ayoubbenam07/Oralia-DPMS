import * as treatmentsService from './treatments.service.js';

/**
 * POST / — Create a new treatment plan.
 */
export async function createTreatment(req, res) {
  try {
    const treatment = await treatmentsService.createTreatment(req.body);
    res.status(201).json(treatment);
  } catch (err) {
    console.error('Error creating treatment:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * GET /patient/:patientId — Get all treatment plans for a patient.
 */
export async function getPatientTreatments(req, res) {
  try {
    const treatments = await treatmentsService.getPatientTreatments(
      req.params.patientId,
      req.user,
    );
    res.status(200).json(treatments);
  } catch (err) {
    console.error('Error fetching patient treatments:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id — Update a treatment plan.
 */
export async function updateTreatment(req, res) {
  try {
    const treatment = await treatmentsService.updateTreatment(req.params.id, req.body);
    res.status(200).json(treatment);
  } catch (err) {
    console.error('Error updating treatment:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
