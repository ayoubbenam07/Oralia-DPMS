import * as analyticsService from './analytics.service.js';

export async function getDailySummary(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const summary = await analyticsService.getDailySummary(query.date, req.user);
    return res.status(200).json(summary);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}
