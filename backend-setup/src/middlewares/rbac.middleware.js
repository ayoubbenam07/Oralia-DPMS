/**
 * Role-Based Access Control (RBAC) middleware.
 * Enforces C1: Restricts endpoints to specified staff roles.
 * 
 * Usage: requireRole('DENTIST', 'INFORMATICIENNE')
 * 
 * Must be used AFTER authenticate middleware.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || req.user.tokenType !== 'staff') {
      return res.status(403).json({ error: 'Staff access only' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required roles: ${allowedRoles.join(', ')}. Your role: ${req.user.role}`,
      });
    }

    next();
  };
}

/**
 * Allows all staff roles.
 */
export function allStaff(req, res, next) {
  if (!req.user || req.user.tokenType !== 'staff') {
    return res.status(403).json({ error: 'Staff access only' });
  }
  next();
}

/**
 * Queue Privacy Filter for patient endpoints.
 * Ensures patient tokens can only see their own queue position,
 * not other patients' names or total clinic headcount.
 */
export function queuePrivacyFilter(req, res, next) {
  // Mark the request so services know to filter queue data
  if (req.user && req.user.tokenType === 'patient') {
    req.isPatientView = true;
    req.patientId = req.user.patientId;
  }
  next();
}

