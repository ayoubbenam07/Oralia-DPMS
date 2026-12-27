import * as paymentsService from './payments.service.js';

export async function createPayment(req, res) {
  try {
    const result = await paymentsService.createPayment(req.body, req.user.id, req.get('Idempotency-Key'));
    res.status(201).json(result);
  } catch (err) {
    console.error('Error creating payment:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function getReceipt(req, res) {
  try { res.status(200).json(await paymentsService.getReceipt(req.params.paymentId)); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function getReceiptArchive(req, res) {
  try { res.status(200).json(await paymentsService.getReceiptArchive(req.query.search)); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function requestCancellation(req, res) {
  try { res.status(201).json(await paymentsService.requestCancellation(req.params.paymentId, req.body.reason, req.user.id)); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function getCancellationRequests(req, res) {
  try { res.status(200).json(await paymentsService.getCancellationRequests()); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function reviewCancellation(req, res) {
  try { res.status(200).json(await paymentsService.reviewCancellation(req.params.requestId, req.body, req.user.id)); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function getPatientPayments(req, res) {
  try {
    const result = await paymentsService.getPatientPayments(req.params.patientId);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error fetching patient payments:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function getPaymentTotals(req, res) {
  try {
    const { period, date } = req.query;
    const totals = await paymentsService.getPaymentTotals(period, date);
    res.status(200).json(totals);
  } catch (err) {
    console.error('Error fetching payment totals:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function getFinancialVault(req, res) {
  try { res.status(200).json(await paymentsService.getFinancialVault()); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

export async function getReceivables(req, res) {
  try { res.status(200).json(await paymentsService.getReceivables()); }
  catch (err) { res.status(err.statusCode || 500).json({ error: err.message }); }
}

