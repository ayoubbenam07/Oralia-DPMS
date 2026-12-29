import * as treatmentsService from './treatments.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function createTreatment(req, res) {
  try {
    const treatment = await treatmentsService.createTreatment(req.body, req.user, req.ip);
    return res.status(201).json(treatment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getPatientTreatments(req, res) {
  try {
    const treatments = await treatmentsService.getPatientTreatments(req.params.patientId, req.user);
    return res.status(200).json(treatments);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function updateTreatment(req, res) {
  try {
    const treatment = await treatmentsService.updateTreatment(req.params.id, req.body, req.user, req.ip);
    return res.status(200).json(treatment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function addTreatmentPlanItem(req, res) {
  try {
    const item = await treatmentsService.addTreatmentPlanItem(req.params.id, req.body);
    return res.status(201).json(item);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function updateTreatmentPlanItem(req, res) {
  try {
    const item = await treatmentsService.updateTreatmentPlanItem(req.params.itemId, req.body);
    return res.status(200).json(item);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function archiveTreatmentPlan(req, res) {
  try {
    const plan = await treatmentsService.archiveTreatmentPlan(req.params.id, req.user, req.ip);
    return res.status(200).json(plan);
  } catch (err) {
    return handleError(res, err);
  }
}
