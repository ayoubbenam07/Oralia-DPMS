import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import prisma from '../config/db.js';

/**
 * Verifies JWT from Authorization header.
 * For staff tokens, also verifies active status and non-revoked session (if sid present).
 */
export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (decoded.tokenType === 'staff') {
      const staff = await prisma.staffUser.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          role: true,
          pcStation: true,
          isActive: true,
          canViewTotals: true,
          mustChangePassword: true,
        },
      });

      if (!staff || !staff.isActive) {
        return res.status(401).json({ error: 'Staff account is disabled or missing' });
      }

      if (decoded.sid) {
        const session = await prisma.staffSession.findUnique({
          where: { id: decoded.sid },
          select: { revokedAt: true, expiresAt: true },
        });
        if (!session || session.revokedAt || session.expiresAt < new Date()) {
          return res.status(401).json({ error: 'Session revoked or expired' });
        }
      }

      req.user = {
        ...decoded,
        role: staff.role,
        pcStation: staff.pcStation,
        canViewTotals: staff.canViewTotals,
        mustChangePassword: staff.mustChangePassword,
      };
    } else if (decoded.tokenType === 'patient') {
      const patient = await prisma.patient.findUnique({
        where: { id: decoded.patientId || decoded.id },
        select: { id: true, isArchived: true },
      });
      if (!patient || patient.isArchived) {
        return res.status(401).json({ error: 'Patient account unavailable' });
      }
      req.user = decoded;
    } else {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Allows only staff tokens (tokenType === 'staff').
 */
export function staffOnly(req, res, next) {
  if (!req.user || req.user.tokenType !== 'staff') {
    return res.status(403).json({ error: 'Staff access only' });
  }
  return next();
}

/**
 * Allows only patient tokens (tokenType === 'patient').
 */
export function patientOnly(req, res, next) {
  if (!req.user || req.user.tokenType !== 'patient') {
    return res.status(403).json({ error: 'Patient access only' });
  }
  return next();
}

/**
 * Allows both staff and patient tokens.
 */
export function staffOrPatient(req, res, next) {
  if (!req.user || !['staff', 'patient'].includes(req.user.tokenType)) {
    return res.status(403).json({ error: 'Authentication required' });
  }
  return next();
}
