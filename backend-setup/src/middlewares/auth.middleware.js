import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Verifies JWT from Authorization header.
 * Sets req.user = { id, role, pcStation, tokenType } for staff tokens
 * Sets req.user = { id, patientId, tokenType } for patient tokens
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Allows only staff tokens (tokenType === 'staff').
 * Must be used after authenticate.
 */
export function staffOnly(req, res, next) {
  if (!req.user || req.user.tokenType !== 'staff') {
    return res.status(403).json({ error: 'Staff access only' });
  }
  next();
}

/**
 * Allows only patient tokens (tokenType === 'patient').
 * Must be used after authenticate.
 */
export function patientOnly(req, res, next) {
  if (!req.user || req.user.tokenType !== 'patient') {
    return res.status(403).json({ error: 'Patient access only' });
  }
  next();
}

/**
 * Allows both staff and patient tokens.
 * Must be used after authenticate.
 */
export function staffOrPatient(req, res, next) {
  if (!req.user || !['staff', 'patient'].includes(req.user.tokenType)) {
    return res.status(403).json({ error: 'Authentication required' });
  }
  next();
}

