import * as service from './plans.service.js';

const handle = (res, action, status = 200) => action().then((result) => res.status(status).json(result)).catch((err) => {
  if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
  console.error('Plans request failed:', err);
  return res.status(500).json({ error: 'Internal Server Error' });
});
export const getEstimates = (req, res) => handle(res, () => service.getEstimates(req.query));
export const createEstimate = (req, res) => handle(res, () => service.createEstimate(req.body, req.user.id), 201);
export const transitionEstimate = (req, res) => handle(res, () => service.transitionEstimate(req.params.id, req.body.status));
export const reviseEstimate = (req, res) => handle(res, () => service.reviseEstimate(req.params.id, req.body));
export const createCareSheet = (req, res) => handle(res, () => service.createCareSheet(req.body, req.user.id), 201);
export const getCareSheets = (req, res) => {
  const { patientId } = req.query;
  if (patientId !== undefined && (typeof patientId !== 'string' || !patientId.trim())) return res.status(400).json({ error: 'patientId must be a non-empty string' });
  return handle(res, () => service.getCareSheets(patientId));
};
export const getClinicActs = (req, res) => handle(res, () => service.getClinicActs());
