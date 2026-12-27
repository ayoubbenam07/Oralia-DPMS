import * as prescriptionsService from './prescriptions.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function createPrescription(req, res) {
  try {
    const prescription = await prescriptionsService.createPrescription(req.body, req.user, req.ip);
    return res.status(201).json(prescription);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getMyPrescriptions(req, res) {
  try {
    const prescriptions = await prescriptionsService.getMyPrescriptions(req.user.patientId);
    return res.status(200).json(prescriptions);
  } catch (err) {
    return handleError(res, err);
  }
}
