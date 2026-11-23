import * as analyticsService from './analytics.service.js';

export async function getDailySummary(req, res) {
  try {
    const summary = await analyticsService.getDailySummary(req.query.date, req.user?.role);
    res.status(200).json(summary);
  } catch (err) {
    console.error('Error fetching analytics summary:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

