import * as paymentsService from './payments.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function getPaymentCodes(req, res) {
  try { return res.status(200).json(await paymentsService.getPaymentCodes()); }
  catch (err) { return handleError(res, err); }
}

export async function createPayment(req, res) {
  try {
    const result = await paymentsService.createPayment(req.body, req.user, req.get('Idempotency-Key'), req.ip);
    return res.status(201).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getReceipt(req, res) {
  try { return res.status(200).json(await paymentsService.getReceipt(req.params.paymentId, req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function getReceiptArchive(req, res) {
  try { return res.status(200).json(await paymentsService.getReceiptArchive(req.validatedQuery?.search ?? req.query.search, req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function requestCancellation(req, res) {
  try { return res.status(201).json(await paymentsService.requestCancellation(req.params.paymentId, req.body.reason, req.user.id, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getCancellationRequests(req, res) {
  try { return res.status(200).json(await paymentsService.getCancellationRequests(req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function reviewCancellation(req, res) {
  try { return res.status(200).json(await paymentsService.reviewCancellation(req.params.requestId, req.body, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getPatientPayments(req, res) {
  try {
    const result = await paymentsService.getPatientPayments(req.params.patientId, req.user);
    return res.status(200).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getPaymentTotals(req, res) {
  try {
    const { period, date } = req.validatedQuery || req.query;
    const totals = await paymentsService.getPaymentTotals(period, date, req.user);
    return res.status(200).json(totals);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getFinancialVault(req, res) {
  try { return res.status(200).json(await paymentsService.getFinancialVault(req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function getReceivables(req, res) {
  try { return res.status(200).json(await paymentsService.getReceivables(req.user)); }
  catch (err) { return handleError(res, err); }
}
