import * as authService from './auth.service.js';

/**
 * POST /auth/staff/login
 * Authenticate a staff user and return a JWT.
 */
export async function staffLogin(req, res) {
  try {
    const result = await authService.staffLogin(req.body);
    res.status(200).json(result);
  } catch (err) {
    console.error('Staff login error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * POST /auth/patient/login
 * Authenticate or register a patient and return a JWT.
 */
export async function patientLogin(req, res) {
  try {
    const result = await authService.patientLogin(req.body);
    const statusCode = result.isNewlyCreated ? 201 : 200;
    res.status(statusCode).json(result);
  } catch (err) {
    console.error('Patient login error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * PATCH /auth/patient/fcm-token
 * Update the authenticated patient's FCM push token.
 */
export async function updateFcmToken(req, res) {
  try {
    const result = await authService.updateFcmToken(req.user.patientId, req.body.fcmToken);
    res.status(200).json(result);
  } catch (err) {
    console.error('FCM token update error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}
