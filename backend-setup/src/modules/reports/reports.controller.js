import * as service from './reports.service.js';

export async function getReport(req, res) {
  try {
    return res.status(200).json(await service.getReport(req.params.reportKey, req.validatedQuery || req.query));
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function runBuilder(req, res) {
  try {
    return res.status(200).json(await service.runBuilder(req.body));
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}
