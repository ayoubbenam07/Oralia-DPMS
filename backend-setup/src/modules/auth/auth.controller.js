import * as authService from './auth.service.js';

export async function staffLogin(req, res) {
  try {
    const result = await authService.staffLogin(req.body, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    const payload = { error: status >= 500 ? 'Internal server error' : err.message };
    if (err.lockedUntil) payload.lockedUntil = err.lockedUntil;
    return res.status(status).json(payload);
  }
}

export async function refreshStaffSession(req, res) {
  try {
    const result = await authService.refreshStaffSession(req.body.refreshToken, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function logoutStaff(req, res) {
  try {
    const result = await authService.logoutStaff(req.user, req.body?.refreshToken, req.ip);
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function changeStaffPassword(req, res) {
  try {
    const result = await authService.changeStaffPassword(req.user.id, req.body, req.ip);
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function requestPasswordReset(req, res) {
  try {
    const result = await authService.requestPasswordReset(req.body.username);
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function patientLogin(req, res) {
  try {
    const result = await authService.patientLogin(req.body);
    const statusCode = result.isNewlyCreated ? 201 : 200;
    return res.status(statusCode).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}

export async function updateFcmToken(req, res) {
  try {
    const result = await authService.updateFcmToken(req.user.patientId, req.body.fcmToken);
    return res.status(200).json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
  }
}
