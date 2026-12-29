import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../../config/db.js';
import { writeAuditLog } from '../../config/dbContext.js';
import { httpError } from '../../utils/dental.util.js';

const ROLE_LABELS = {
  DENTIST: 'Dentiste',
  INFORMATICIENNE: 'Informaticienne',
  RECEPTIONIST: 'Réceptionniste',
  ASSISTANT: 'Assistante',
};

const DENTIST_ONLY_ZONES = new Set([
  'payments_totals',
  'reports',
  'backup',
  'journal',
  'settings',
  'users',
]);

const DEFAULT_MATRIX = {
  DENTIST: {
    overview: true, queue: true, agenda: true, patients_identity: true,
    patients_clinical: true, anamnese: true, plans_prices: true,
    payments_one: true, payments_totals: true, relances: true,
    lab: true, stock: true, sterilisation: true, reports: true,
    announcements_publish: true, announcements_read: true,
    backup: true, journal: true, settings: true, users: true,
  },
  INFORMATICIENNE: {
    overview: true, queue: true, agenda: true, patients_identity: true,
    patients_clinical: true, anamnese: true, plans_prices: true,
    payments_one: false, payments_totals: false, relances: true,
    lab: true, stock: true, sterilisation: true, reports: false,
    announcements_publish: true, announcements_read: true,
    backup: false, journal: false, settings: false, users: false,
  },
  RECEPTIONIST: {
    overview: true, queue: true, agenda: true, patients_identity: true,
    patients_clinical: false, anamnese: false, plans_prices: false,
    payments_one: true, payments_totals: false, relances: true,
    lab: false, stock: true, sterilisation: false, reports: false,
    announcements_publish: false, announcements_read: true,
    backup: false, journal: false, settings: false, users: false,
  },
  ASSISTANT: {
    overview: true, queue: true, agenda: true, patients_identity: true,
    patients_clinical: true, anamnese: true, plans_prices: false,
    payments_one: false, payments_totals: false, relances: false,
    lab: false, stock: true, sterilisation: true, reports: false,
    announcements_publish: false, announcements_read: false,
    backup: false, journal: false, settings: false, users: false,
  },
};

function formatUserRecord(user) {
  const parts = user.fullName.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : user.fullName.slice(0, 2).toUpperCase();

  let status = 'ACTIVE';
  if (!user.isActive) status = 'DISABLED';
  else if (user.lockedUntil && user.lockedUntil > new Date()) status = 'LOCKED';

  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    initials,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role] || user.role,
    pcStation: user.pcStation || '',
    canViewTotals: user.canViewTotals,
    mustChangePassword: user.mustChangePassword,
    lastAccessLabel: user.lastLoginAt ? user.lastLoginAt.toISOString() : 'Jamais connecté',
    status,
  };
}

export async function listUsers() {
  const users = await prisma.staffUser.findMany({
    orderBy: [{ role: 'asc' }, { fullName: 'asc' }],
  });
  return users.map(formatUserRecord);
}

export async function createUser(data, actor, ipAddress) {
  const cleanUsername = data.username.trim().toLowerCase();
  const exists = await prisma.staffUser.findUnique({ where: { username: cleanUsername } });
  if (exists) throw httpError('Username already exists', 409);

  const policy = await getSecurityPolicy();
  if (data.temporaryPassword.length < policy.minPasswordLength) {
    throw httpError(`Temporary password must be at least ${policy.minPasswordLength} characters`, 400);
  }

  const passwordHash = await bcrypt.hash(data.temporaryPassword, 12);
  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.create({
      data: {
        fullName: data.fullName,
        username: cleanUsername,
        passwordHash,
        role: data.role,
        pcStation: data.pcStation,
        isActive: true,
        canViewTotals: data.role === 'DENTIST',
        mustChangePassword: true,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'STAFF_USER_CREATED',
      objectType: 'StaffUser',
      objectId: user.id,
      afterJson: { username: user.username, role: user.role, pcStation: user.pcStation },
      ipAddress,
    });
    return user;
  });

  return formatUserRecord(created);
}

export async function updateUserStatus(userId, status, actor, ipAddress) {
  if (userId === actor.id && status === 'DISABLED') {
    throw httpError('You cannot disable your own active Dentist account', 400);
  }

  const existing = await prisma.staffUser.findUnique({ where: { id: userId } });
  if (!existing) throw httpError('Staff user not found', 404);

  const isActive = status === 'ACTIVE';
  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.staffUser.update({
      where: { id: userId },
      data: {
        isActive,
        ...(isActive ? { failedLoginAttempts: 0, lockedUntil: null } : {}),
      },
    });
    if (!isActive) {
      await tx.staffSession.updateMany({
        where: { staffUserId: userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: isActive ? 'STAFF_USER_ENABLED' : 'STAFF_USER_DISABLED',
      objectType: 'StaffUser',
      objectId: userId,
      beforeJson: { isActive: existing.isActive },
      afterJson: { isActive },
      ipAddress,
    });
    return user;
  });

  return formatUserRecord(updated);
}

export async function resetUserPassword(userId, actor, ipAddress) {
  const existing = await prisma.staffUser.findUnique({ where: { id: userId } });
  if (!existing) throw httpError('Staff user not found', 404);

  const temporaryPassword = `Oralia-${crypto.randomBytes(6).toString('base64url')}9`;
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);

  await prisma.$transaction(async (tx) => {
    await tx.staffUser.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
    await tx.staffSession.updateMany({
      where: { staffUserId: userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'STAFF_PASSWORD_RESET',
      objectType: 'StaffUser',
      objectId: userId,
      ipAddress,
    });
  });

  return { temporaryPassword };
}

export async function unlockUser(userId, actor, ipAddress) {
  const existing = await prisma.staffUser.findUnique({ where: { id: userId } });
  if (!existing) throw httpError('Staff user not found', 404);

  await prisma.$transaction(async (tx) => {
    await tx.staffUser.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'STAFF_USER_UNLOCKED',
      objectType: 'StaffUser',
      objectId: userId,
      ipAddress,
    });
  });

  return { ok: true };
}

export async function getPermissions() {
  const rows = await prisma.rolePermission.findMany();
  const matrix = structuredClone(DEFAULT_MATRIX);
  for (const row of rows) {
    if (matrix[row.role]) {
      matrix[row.role][row.zone] = DENTIST_ONLY_ZONES.has(row.zone) && row.role !== 'DENTIST'
        ? false
        : row.allowed;
    }
  }
  return matrix;
}

export async function updatePermissions(matrix, actor, ipAddress) {
  for (const [role, zones] of Object.entries(matrix)) {
    if (role !== 'DENTIST') {
      for (const zone of Object.keys(zones)) {
        if (DENTIST_ONLY_ZONES.has(zone) && zones[zone] === true) {
          throw httpError(`Zone "${zone}" is locked to DENTIST only (rule R2)`, 400);
        }
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const [role, zones] of Object.entries(matrix)) {
      for (const [zone, allowed] of Object.entries(zones)) {
        await tx.rolePermission.upsert({
          where: { role_zone: { role, zone } },
          create: { role, zone, allowed, updatedById: actor.id },
          update: { allowed, updatedById: actor.id },
        });
      }
    }
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'PERMISSIONS_UPDATED',
      objectType: 'RolePermission',
      objectId: 'matrix',
      afterJson: matrix,
      ipAddress,
    });
  });

  return getPermissions();
}

export async function getSecurityPolicy() {
  const policy = await prisma.securityPolicy.findUnique({ where: { id: 'default' } });
  return (
    policy || {
      id: 'default',
      idleLockMinutes: 5,
      maxFailedAttempts: 5,
      lockDurationMinutes: 15,
      minPasswordLength: 12,
    }
  );
}

export async function updateSecurityPolicy(data, actor, ipAddress) {
  const updated = await prisma.$transaction(async (tx) => {
    const policy = await tx.securityPolicy.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        idleLockMinutes: data.idleLockMinutes,
        maxFailedAttempts: data.maxFailedAttempts,
        lockDurationMinutes: data.lockDurationMinutes ?? 15,
        minPasswordLength: data.minPasswordLength,
        updatedById: actor.id,
      },
      update: {
        idleLockMinutes: data.idleLockMinutes,
        maxFailedAttempts: data.maxFailedAttempts,
        ...(data.lockDurationMinutes !== undefined ? { lockDurationMinutes: data.lockDurationMinutes } : {}),
        minPasswordLength: data.minPasswordLength,
        updatedById: actor.id,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'SECURITY_POLICY_UPDATED',
      objectType: 'SecurityPolicy',
      objectId: 'default',
      afterJson: data,
      ipAddress,
    });
    return policy;
  });
  return updated;
}

export async function getLoginAttempts() {
  const rows = await prisma.loginAttempt.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return rows.map((row) => ({
    id: row.id,
    username: row.username,
    station: row.station || 'N/A',
    timestamp: row.createdAt.toISOString(),
    outcome: row.outcome,
    detail: row.detail || '',
  }));
}

export async function getAuditLogs() {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { actor: { select: { id: true, fullName: true, username: true } } },
  });
}

export async function getBackups() {
  const rows = await prisma.backupLog.findMany({
    orderBy: { startedAt: 'desc' },
    take: 50,
    include: { triggeredBy: { select: { id: true, fullName: true } } },
  });
  return rows.map((r) => ({
    ...r,
    sizeBytes: r.sizeBytes !== null ? Number(r.sizeBytes) : null,
  }));
}

export async function createBackupLog(data, actor, ipAddress) {
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.backupLog.create({
      data: {
        backupType: data.backupType,
        status: data.status,
        filePath: data.filePath ?? null,
        sizeBytes: data.sizeBytes != null ? BigInt(data.sizeBytes) : null,
        checksumSha256: data.checksumSha256 ?? null,
        completedAt: data.status === 'COMPLETED' ? new Date() : null,
        triggeredById: actor.id,
        notes: data.notes ?? null,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'BACKUP_LOGGED',
      objectType: 'BackupLog',
      objectId: row.id,
      afterJson: { backupType: row.backupType, status: row.status },
      ipAddress,
    });
    return row;
  });

  return {
    ...created,
    sizeBytes: created.sizeBytes !== null ? Number(created.sizeBytes) : null,
  };
}

export async function getNotificationsForUser(user) {
  return prisma.clinicNotification.findMany({
    where: {
      OR: [{ targetRole: user.role }, { targetUserId: user.id }, { targetRole: null, targetUserId: null }],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

export async function markNotificationRead(id, user) {
  const existing = await prisma.clinicNotification.findUnique({ where: { id } });
  if (!existing) throw httpError('Notification not found', 404);
  if (
    (existing.targetUserId && existing.targetUserId !== user.id) ||
    (existing.targetRole && existing.targetRole !== user.role)
  ) {
    throw httpError('Access denied for this notification', 403);
  }
  return prisma.clinicNotification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function getSystemStatus() {
  const latestBackup = await prisma.backupLog.findFirst({
    where: { status: 'COMPLETED' },
    orderBy: { completedAt: 'desc' },
  });
  const lastBackupAt = latestBackup?.completedAt?.toISOString() || null;
  const backupOverdue =
    !latestBackup?.completedAt ||
    Date.now() - latestBackup.completedAt.getTime() > 48 * 3600 * 1000;

  return {
    syncPeerOnline: true,
    lastSavedAt: new Date().toISOString(),
    lastBackupAt,
    backupOverdue,
    appVersion: '1.0.0',
  };
}
