import prisma from '../../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../../config/env.js';

/**
 * Authenticate a staff user by username and password.
 * Returns a signed JWT containing { id, role, pcStation, tokenType: 'staff' }.
 */
export async function staffLogin({ username, password }) {
  const staff = await prisma.staffUser.findUnique({
    where: { username, isActive: true },
  });

  if (!staff) {
    const error = new Error('Invalid username or password');
    error.statusCode = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, staff.passwordHash);
  if (!isMatch) {
    const error = new Error('Invalid username or password');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    {
      id: staff.id,
      role: staff.role,
      pcStation: staff.pcStation,
      tokenType: 'staff',
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );

  return { token, staff: { id: staff.id, fullName: staff.fullName, role: staff.role, pcStation: staff.pcStation } };
}

/**
 * Authenticate or register a patient by surname, firstName, and telephone.
 * - If a patient with the given telephone exists, returns their data + JWT.
 * - If not found, creates a new Patient (isNewPatient: true, appAccountActivated: true) and returns JWT.
 * Also returns a `isNewlyCreated` flag to indicate first-time registration.
 */
export async function patientLogin({ surname, firstName, telephone }) {
  let patient = await prisma.patient.findUnique({
    where: { telephone },
  });

  let isNewlyCreated = false;

  if (!patient) {
    patient = await prisma.patient.create({
      data: {
        surname,
        firstName,
        telephone,
        isNewPatient: true,
        appAccountActivated: true,
      },
    });
    isNewlyCreated = true;
  }

  const token = jwt.sign(
    {
      id: patient.id,
      patientId: patient.id,
      tokenType: 'patient',
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );

  return { token, patient, isNewlyCreated };
}

/**
 * Update the FCM push token for a patient (used for live queue notifications & reminders).
 */
export async function updateFcmToken(patientId, fcmToken) {
  const patient = await prisma.patient.update({
    where: { id: patientId },
    data: { fcmPushToken: fcmToken },
  });

  return { id: patient.id, fcmPushToken: patient.fcmPushToken };
}
