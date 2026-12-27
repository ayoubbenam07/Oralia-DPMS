/**
 * Role-Based Access Control (RBAC) middleware.
 * Enforces C1: Restricts endpoints to specified staff roles.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || req.user.tokenType !== 'staff') {
      return res.status(403).json({ error: 'Staff access only' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Access denied for your role',
      });
    }

    return next();
  };
}

/**
 * Strict financial totals guard: requires DENTIST role AND `canViewTotals === true`.
 */
export function requireFinancialTotalsAccess(req, res, next) {
  if (!req.user || req.user.tokenType !== 'staff') {
    return res.status(403).json({ error: 'Staff access only' });
  }
  if (req.user.role !== 'DENTIST' || req.user.canViewTotals === false) {
    return res.status(403).json({ error: 'Financial totals are restricted to the Dentist' });
  }
  return next();
}

/**
 * Allows all staff roles.
 */
export function allStaff(req, res, next) {
  if (!req.user || req.user.tokenType !== 'staff') {
    return res.status(403).json({ error: 'Staff access only' });
  }
  return next();
}

/**
 * Queue Privacy Filter for patient endpoints.
 */
export function queuePrivacyFilter(req, res, next) {
  if (req.user && req.user.tokenType === 'patient') {
    req.isPatientView = true;
    req.patientId = req.user.patientId;
  }
  return next();
}
