import * as appointmentsService from './appointments.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function getAppointmentsByDate(req, res) {
  try {
    const result = await appointmentsService.getAppointmentsByDate((req.validatedQuery || req.query).date);
    return res.status(200).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getQuotaStatus(req, res) {
  try {
    const result = await appointmentsService.getQuotaStatus((req.validatedQuery || req.query).date);
    return res.status(200).json(result);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function createStaffBooking(req, res) {
  try {
    const appointment = await appointmentsService.createStaffBooking(req.body, req.user, req.ip);
    return res.status(201).json(appointment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function createNewPatientBooking(req, res) {
  try {
    const appointment = await appointmentsService.createNewPatientBooking(req.body);
    return res.status(201).json(appointment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function getMyAppointments(req, res) {
  try {
    const appointments = await appointmentsService.getMyAppointments(req.user.patientId);
    return res.status(200).json(appointments);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function confirmAppointment(req, res) {
  try {
    const appointment = await appointmentsService.confirmAppointment(req.params.id, req.user.patientId);
    return res.status(200).json(appointment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function updateAppointmentStatus(req, res) {
  try {
    const appointment = await appointmentsService.updateAppointmentStatus(
      req.params.id,
      req.body.status,
      req.body.cancelReason,
      req.user,
      req.ip
    );
    return res.status(200).json(appointment);
  } catch (err) {
    return handleError(res, err);
  }
}

export async function reportAbsence(req, res) {
  try {
    const appointment = await appointmentsService.reportAbsence(req.params.id, req.user.patientId);
    return res.status(200).json(appointment);
  } catch (err) {
    return handleError(res, err);
  }
}
