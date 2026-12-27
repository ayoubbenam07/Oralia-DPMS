import * as service from './reports.service.js';
export async function getReport(req, res) { try { res.status(200).json(await service.getReport(req.params.reportKey, req.query)); } catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); } }
export async function runBuilder(req, res) { try { res.status(200).json(await service.runBuilder(req.body)); } catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); } }
