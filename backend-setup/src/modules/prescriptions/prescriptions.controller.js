import * as prescriptionsService from './prescriptions.service.js';

export async function createPrescription(req, res) {
  try {
    const prescription = await prescriptionsService.createPrescription(req.body);
    res.status(201).json(prescription);
  } catch (err) {
    console.error('Error creating prescription:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function getMyPrescriptions(req, res) {
  try {
    const prescriptions = await prescriptionsService.getMyPrescriptions(req.user.patientId);
    res.status(200).json(prescriptions);
  } catch (err) {
    console.error('Error fetching prescriptions:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

