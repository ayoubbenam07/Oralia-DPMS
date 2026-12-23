import * as appointmentsService from './appointments.service.js';

/**
 * GET / — Get appointments by date, split by shift.
 */
export async function getAppointmentsByDate(req, res) {
  try {
    const result = await appointmentsService.getAppointmentsByDate(req.query.date);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error fetching appointments:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * GET /quota-status — Get new vs existing patient quota for a date.
 */
export async function getQuotaStatus(req, res) {
  try {
    const result = await appointmentsService.getQuotaStatus(req.query.date);
    res.status(200).json(result);
  } catch (err) {
    console.error('Error fetching quota status:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /staff — Staff creates an appointment for an existing patient.
 */
export async function createStaffBooking(req, res) {
  try {
    const appointment = await appointmentsService.createStaffBooking(req.body);
    res.status(201).json(appointment);
  } catch (err) {
    console.error('Error creating staff booking:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /new-patient — Public route for new patient booking.
 */
export async function createNewPatientBooking(req, res) {
  try {
    const appointment = await appointmentsService.createNewPatientBooking(req.body);
    res.status(201).json(appointment);
  } catch (err) {
    console.error('Error creating new patient booking:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * GET /my — Patient views their own appointments.
 */
export async function getMyAppointments(req, res) {
  try {
    const appointments = await appointmentsService.getMyAppointments(req.user.patientId);
    res.status(200).json(appointments);
  } catch (err) {
    console.error('Error fetching my appointments:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id/confirm — Patient confirms their appointment.
 */
export async function confirmAppointment(req, res) {
  try {
    const appointment = await appointmentsService.confirmAppointment(
      req.params.id,
      req.user.patientId,
    );
    res.status(200).json(appointment);
  } catch (err) {
    console.error('Error confirming appointment:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id/status — Staff updates appointment status.
 */
export async function updateAppointmentStatus(req, res) {
  try {
    const appointment = await appointmentsService.updateAppointmentStatus(
      req.params.id,
      req.body.status,
    );
    res.status(200).json(appointment);
  } catch (err) {
    console.error('Error updating appointment status:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /:id/absence — Patient reports they cannot attend.
 */
export async function reportAbsence(req, res) {
  try {
    const appointment = await appointmentsService.reportAbsence(
      req.params.id,
      req.user.patientId,
    );
    res.status(200).json(appointment);
  } catch (err) {
    console.error('Error reporting absence:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
