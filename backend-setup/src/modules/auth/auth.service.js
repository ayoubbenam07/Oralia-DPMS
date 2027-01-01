import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/db.js';
import env from '../../config/env.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { normalizePhone, httpError } from '../../utils/dental.util.js';

// Precomputed dummy hash to keep invalid-username login timing uniform
const DUMMY_PASSWORD_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8u4o1x1cY5y3s8Q1r5U0p5H2w4j9W.';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseRefreshExpiryMs() {
  const val = String(env.JWT_REFRESH_EXPIRES_IN || '7d').trim();
  const m = val.match(/^(\d+)([smhd])$/);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const num = parseInt(m[1], 10);
  const mult = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2]];
  return num * mult;
}

async function getSecurityPolicy() {
  const policy = await prisma.securityPolicy.findUnique({ where: { id: 'default' } });
  return (
    policy || {
      idleLockMinutes: 5,
      maxFailedAttempts: 5,
      lockDurationMinutes: 15,
      minPasswordLength: 12,
    }
  );
}

function issueStaffAccessToken(staff, sessionId) {
  return jwt.sign(
    {
      id: staff.id,
      role: staff.role,
      pcStation: staff.pcStation,
      tokenType: 'staff',
      sid: sessionId,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

async function createStaffSession(staffUserId, meta = {}) {
  const rawRefresh = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + parseRefreshExpiryMs());
  const session = await prisma.staffSession.create({
    data: {
      staffUserId,
      refreshTokenHash: hashToken(rawRefresh),
      expiresAt,
      ipAddress: meta.ipAddress || null,
      userAgent: meta.userAgent || null,
    },
  });
  return { session, refreshToken: rawRefresh };
}

/**
 * Authenticate a staff user with server-side lockout & login-attempt logging.
 */
export async function staffLogin({ username, password }, meta = {}) {
  const cleanUsername = username.trim().toLowerCase();
  const policy = await getSecurityPolicy();
  const staff = await prisma.staffUser.findUnique({ where: { username: cleanUsername } });

  if (!staff) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    await prisma.loginAttempt.create({
      data: {
        username: cleanUsername,
        station: meta.station || null,
        outcome: 'FAILED',
        detail: 'Unknown username',
        ipAddress: meta.ipAddress || null,
      },
    });
    throw httpError('Invalid username or password', 401);
  }

  if (!staff.isActive) {
    await prisma.loginAttempt.create({
      data: {
        staffUserId: staff.id,
        username: cleanUsername,
        station: staff.pcStation,
        outcome: 'FAILED',
        detail: 'Account disabled',
        ipAddress: meta.ipAddress || null,
      },
    });
    throw httpError('Account is disabled. Contact the Dentist.', 403);
  }

  if (staff.lockedUntil && staff.lockedUntil > new Date()) {
    await prisma.loginAttempt.create({
      data: {
        staffUserId: staff.id,
        username: cleanUsername,
        station: staff.pcStation,
        outcome: 'LOCKED',
        detail: `Locked until ${staff.lockedUntil.toISOString()}`,
        ipAddress: meta.ipAddress || null,
      },
    });
    const err = httpError('Account temporarily locked due to too many failed attempts', 423);
    err.lockedUntil = staff.lockedUntil;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, staff.passwordHash);
  if (!isMatch) {
    const nextAttempts = (staff.lockedUntil && staff.lockedUntil <= new Date() ? 0 : staff.failedLoginAttempts) + 1;
    const shouldLock = nextAttempts >= policy.maxFailedAttempts;
    const lockUntil = shouldLock
      ? new Date(Date.now() + policy.lockDurationMinutes * 60_000)
      : null;

    await prisma.staffUser.update({
      where: { id: staff.id },
      data: {
        failedLoginAttempts: nextAttempts,
        lockedUntil: lockUntil,
      },
    });

    await prisma.loginAttempt.create({
      data: {
        staffUserId: staff.id,
        username: cleanUsername,
        station: staff.pcStation,
        outcome: shouldLock ? 'LOCKED' : 'FAILED',
        detail: shouldLock
          ? `Account locked for ${policy.lockDurationMinutes} minutes after ${nextAttempts} failed attempts`
          : `Failed attempt ${nextAttempts}/${policy.maxFailedAttempts}`,
        ipAddress: meta.ipAddress || null,
      },
    });

    if (shouldLock) {
      const err = httpError('Account temporarily locked due to too many failed attempts', 423);
      err.lockedUntil = lockUntil;
      throw err;
    }

    throw httpError('Invalid username or password', 401);
  }

  const now = new Date();
  await prisma.staffUser.update({
    where: { id: staff.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
    },
  });

  await prisma.loginAttempt.create({
    data: {
      staffUserId: staff.id,
      username: cleanUsername,
      station: staff.pcStation,
      outcome: 'SUCCESS',
      detail: 'Authenticated',
      ipAddress: meta.ipAddress || null,
    },
  });

  const { session, refreshToken } = await createStaffSession(staff.id, meta);
  const token = issueStaffAccessToken(staff, session.id);

  await writeAuditLog(prisma, {
    actorId: staff.id,
    actorRole: staff.role,
    action: 'STAFF_LOGIN',
    objectType: 'StaffSession',
    objectId: session.id,
    ipAddress: meta.ipAddress || null,
  });

  const staffPayload = {
    id: staff.id,
    fullName: staff.fullName,
    username: staff.username,
    role: staff.role,
    pcStation: staff.pcStation,
    canViewTotals: staff.canViewTotals,
    mustChangePassword: staff.mustChangePassword,
  };

  return {
    token,
    refreshToken,
    expiresIn: env.JWT_EXPIRES_IN,
    mustChangePassword: staff.mustChangePassword,
    staff: staffPayload,
    user: staffPayload,
  };
}

/**
 * Rotate refresh token and issue a fresh short-lived access JWT.
 */
export async function refreshStaffSession(refreshToken, meta = {}) {
  const tokenHash = hashToken(refreshToken);
  const existing = await prisma.staffSession.findUnique({
    where: { refreshTokenHash: tokenHash },
    include: { staffUser: true },
  });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    throw httpError('Invalid or expired refresh token', 401);
  }

  if (!existing.staffUser.isActive) {
    throw httpError('Staff account is disabled', 403);
  }

  const nextRaw = crypto.randomBytes(48).toString('hex');
  const nextExpires = new Date(Date.now() + parseRefreshExpiryMs());

  const nextSession = await prisma.$transaction(async (tx) => {
    await tx.staffSession.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    return tx.staffSession.create({
      data: {
        staffUserId: existing.staffUserId,
        refreshTokenHash: hashToken(nextRaw),
        expiresAt: nextExpires,
        ipAddress: meta.ipAddress || existing.ipAddress,
        userAgent: meta.userAgent || existing.userAgent,
      },
    });
  });

  const token = issueStaffAccessToken(existing.staffUser, nextSession.id);
  return {
    token,
    refreshToken: nextRaw,
    expiresIn: env.JWT_EXPIRES_IN,
  };
}

/**
 * Revoke the active staff session (logout).
 */
export async function logoutStaff(user, refreshToken = null, ipAddress = null) {
  const now = new Date();
  if (user?.sid) {
    await prisma.staffSession.updateMany({
      where: { id: user.sid, staffUserId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });
  } else if (refreshToken) {
    await prisma.staffSession.updateMany({
      where: { refreshTokenHash: hashToken(refreshToken), staffUserId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  await writeAuditLog(prisma, {
    actorId: user.id,
    actorRole: user.role,
    action: 'STAFF_LOGOUT',
    objectType: 'StaffSession',
    objectId: user.sid || user.id,
    ipAddress,
  });

  return { ok: true };
}

/**
 * Change staff password (A3 first login or voluntary update).
 */
export async function changeStaffPassword(staffId, { currentPassword, newPassword }, ipAddress = null) {
  const policy = await getSecurityPolicy();
  if (newPassword.length < policy.minPasswordLength) {
    throw httpError(`Password must be at least ${policy.minPasswordLength} characters`, 400);
  }

  const staff = await prisma.staffUser.findUnique({ where: { id: staffId } });
  if (!staff || !staff.isActive) {
    throw httpError('Staff account unavailable', 403);
  }

  if (!staff.mustChangePassword) {
    if (!currentPassword) {
      throw httpError('Current password is required', 400);
    }
    const ok = await bcrypt.compare(currentPassword, staff.passwordHash);
    if (!ok) {
      throw httpError('Current password is incorrect', 401);
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction(async (tx) => {
    await tx.staffUser.update({
      where: { id: staff.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        passwordChangedAt: new Date(),
      },
    });
    // Revoke prior sessions on password change
    await tx.staffSession.updateMany({
      where: { staffUserId: staff.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await writeAuditLog(tx, {
      actorId: staff.id,
      actorRole: staff.role,
      action: 'STAFF_PASSWORD_CHANGED',
      objectType: 'StaffUser',
      objectId: staff.id,
      ipAddress,
    });
  });

  return { ok: true };
}

/**
 * Request password reset (A2): creates notification for DENTIST without leaking username validity.
 */
export async function requestPasswordReset(username) {
  const cleanUsername = username.trim().toLowerCase();
  const staff = await prisma.staffUser.findUnique({
    where: { username: cleanUsername },
    select: { id: true, fullName: true, username: true, pcStation: true },
  });

  if (staff) {
    await prisma.clinicNotification.create({
      data: {
        targetRole: 'DENTIST',
        title: 'Demande de réinitialisation de mot de passe',
        body: `${staff.fullName} (${staff.username}) a demandé une réinitialisation de mot de passe.`,
        type: 'PASSWORD_RESET_REQUEST',
      },
    });
  }

  return { ok: true };
}

const PATIENT_LOGIN_SELECT = {
  id: true,
  fileNumber: true,
  surname: true,
  firstName: true,
  telephone: true,
  isNewPatient: true,
};

function matchesIdentity(patient, cleanSurname, cleanFirstName) {
  return (
    patient.surname.trim().toLowerCase() === cleanSurname.toLowerCase() &&
    patient.firstName.trim().toLowerCase() === cleanFirstName.toLowerCase()
  );
}

/**
 * Authenticate or register a patient on the mobile app.
 * - Supports shared family phone numbers (matches on phone + surname + firstName).
 * - Ignores archived patients for active matching and rejects login to archived dossiers.
 * - Prevents phone-only account takeover when `telephone` already belongs to another active patient.
 */
export async function patientLogin({ surname, firstName, telephone }) {
  const cleanSurname = surname.trim();
  const cleanFirstName = firstName.trim();
  const cleanPhone = telephone.trim();
  const normalized = normalizePhone(cleanPhone);

  if (normalized.length < 8) {
    throw httpError('Numéro de téléphone invalide. / Invalid phone number.', 400);
  }

  const phoneFilters = [{ normalizedPhone: normalized }, { telephone: cleanPhone }];
  if (normalized !== cleanPhone) {
    phoneFilters.push({ telephone: normalized });
  }

  const matchingByPhone = await prisma.patient.findMany({
    where: {
      isArchived: false,
      OR: phoneFilters,
    },
    orderBy: { createdAt: 'asc' },
    select: {
      ...PATIENT_LOGIN_SELECT,
      appAccountActivated: true,
    },
  });

  const matched = matchingByPhone.find((p) =>
    matchesIdentity(p, cleanSurname, cleanFirstName)
  );

  let patient;
  let isNewlyCreated = false;

  if (matched) {
    if (!matched.appAccountActivated) {
      patient = await prisma.patient.update({
        where: { id: matched.id },
        data: { appAccountActivated: true },
        select: PATIENT_LOGIN_SELECT,
      });
    } else {
      const { appAccountActivated: _ignored, ...publicPatient } = matched;
      patient = publicPatient;
    }
  } else {
    // Reject login if the matching identity exists as an archived dossier
    const archivedCandidates = await prisma.patient.findMany({
      where: {
        isArchived: true,
        OR: phoneFilters,
      },
      select: {
        id: true,
        surname: true,
        firstName: true,
      },
    });
    const archivedMatch = archivedCandidates.find((p) =>
      matchesIdentity(p, cleanSurname, cleanFirstName)
    );
    if (archivedMatch) {
      throw httpError(
        'Ce dossier patient est archivé. Contactez la réception. / This patient file is archived. Please contact reception.',
        404
      );
    }

    if (matchingByPhone.length > 0) {
      // Phone already belongs to another active patient — do NOT leak or take over their account
      throw httpError(
        'Ce numéro est déjà associé à un autre dossier. Contactez la réception pour activer votre accès. / This phone number is already linked to another patient file.',
        409
      );
    }

    patient = await prisma.patient.create({
      data: {
        surname: cleanSurname,
        firstName: cleanFirstName,
        telephone: cleanPhone,
        normalizedPhone: normalized,
        isNewPatient: true,
        appAccountActivated: true,
      },
      select: PATIENT_LOGIN_SELECT,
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
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  return { token, patient, isNewlyCreated };
}

/**
 * Update the FCM push token for a patient.
 */
export async function updateFcmToken(patientId, fcmToken) {
  const patient = await prisma.patient.update({
    where: { id: patientId },
    data: { fcmPushToken: fcmToken },
    select: { id: true, fcmPushToken: true },
  });

  return patient;
}
