import * as service from './plans.service.js';

const handle = (res, action, status = 200) => action().then((result) => res.status(status).json(result)).catch((err) => res.status(err.statusCode || 500).json({ error: err.message }));
export const getEstimates = (req, res) => handle(res, () => service.getEstimates(req.query));
export const createEstimate = (req, res) => handle(res, () => service.createEstimate(req.body, req.user.id), 201);
export const transitionEstimate = (req, res) => handle(res, () => service.transitionEstimate(req.params.id, req.body.status));
export const reviseEstimate = (req, res) => handle(res, () => service.reviseEstimate(req.params.id, req.body));
export const createCareSheet = (req, res) => handle(res, () => service.createCareSheet(req.body, req.user.id), 201);
export const getCareSheets = (req, res) => handle(res, () => service.getCareSheets(req.query.patientId));
export const getClinicActs = (req, res) => handle(res, () => service.getClinicActs());
