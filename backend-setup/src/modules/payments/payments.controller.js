import * as paymentsService from './payments.service.js';

export async function createPayment(req, res) {
  try {
    const result = await paymentsService.createPayment(req.body, req.user.id);
    res.status(201).json(result);
  } catch (err) {
    console.error('Error creating payment:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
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

