import * as cashflowService from './cashflow.service.js';

const respond = (res, action) => action().then((result) => res.status(200).json(result)).catch((err) => {
  if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
  console.error('Cashflow request failed:', err);
  return res.status(500).json({ error: 'Internal Server Error' });
});
export const submitCashCount = (req, res) => respond(res, () => cashflowService.submitCashCount(req.body.sessionDate, req.body.countedAmountDA, req.user.id));
export const getCashClose = (req, res) => respond(res, () => cashflowService.getCashClose(req.query.sessionDate));
export const closeCash = (req, res) => respond(res, () => cashflowService.closeCash(req.body.sessionDate, req.user.id));
export const getExpenses = (req, res) => respond(res, () => cashflowService.getExpenses(req.query.month));
export const addExpense = (req, res) => respond(res, () => cashflowService.addExpense(req.body, req.user.id));
export const voidExpense = (req, res) => respond(res, () => cashflowService.voidExpense(req.params.id, req.user.id));
export const getProfitability = (req, res) => respond(res, () => cashflowService.getProfitability(req.query.month));
export const getClinicActs = (req, res) => respond(res, () => cashflowService.getClinicActs());
