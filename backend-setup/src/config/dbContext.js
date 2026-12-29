import crypto from 'crypto';
import prisma from './db.js';

const ROLE_SET_SQL = Object.freeze({
  DENTIST: 'SET LOCAL ROLE app_dentist',
  INFORMATICIENNE: 'SET LOCAL ROLE app_informaticienne',
  RECEPTIONIST: 'SET LOCAL ROLE app_receptionist',
  ASSISTANT: 'SET LOCAL ROLE app_assistant',
});

/**
 * Executes a Prisma callback inside a transaction pinned to the caller's
 * PostgreSQL application role via `SET LOCAL ROLE` and session GUCs
 * (`app.current_role`, `app.current_user_id`, `app.current_patient_id`).
 *
 * Limitations:
 * - If the pool connects as a PostgreSQL superuser, `SET LOCAL ROLE` still
 *   downgrades privileges for the duration of the transaction, provided
 *   queries do not call `RESET ROLE`. Production deployments should connect
 *   with a dedicated `NOSUPERUSER NOBYPASSRLS NOINHERIT` role (`oralia_app`).
 */
export async function withDbRole(role, callback, context = {}) {
  const setRoleSql = ROLE_SET_SQL[role];
  if (!setRoleSql) {
    const error = new Error('Invalid database role');
    error.statusCode = 403;
    throw error;
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(setRoleSql);
    await tx.$executeRaw`SELECT set_config('app.current_role', ${role}, true)`;
    await tx.$executeRaw`SELECT set_config('app.current_user_id', ${context.userId || ''}, true)`;
    await tx.$executeRaw`SELECT set_config('app.current_patient_id', ${context.patientId || ''}, true)`;
    return callback(tx);
  });
}

/**
 * Appends an immutable entry to `audit_log`.
 * Uses an INSERT without RETURNING so non-dentist roles (which lack SELECT on `audit_log`)
 * can still append audit records inside `withDbRole` transactions.
 */
export async function writeAuditLog(
  dbClient,
  { actorId = null, actorRole, action, objectType, objectId, beforeJson = null, afterJson = null, ipAddress = null }
) {
  const client = dbClient || prisma;
  const id = crypto.randomUUID();
  const beforeStr = beforeJson !== null && beforeJson !== undefined ? JSON.stringify(beforeJson) : null;
  const afterStr = afterJson !== null && afterJson !== undefined ? JSON.stringify(afterJson) : null;

  await client.$executeRaw`
    INSERT INTO "audit_log" (
      "id", "actor_id", "actor_role", "action", "object_type", "object_id", "before_json", "after_json", "ip_address"
    ) VALUES (
      ${id}::TEXT,
      ${actorId}::TEXT,
      ${actorRole || 'SYSTEM'}::TEXT,
      ${action}::TEXT,
      ${objectType}::TEXT,
      ${String(objectId)}::TEXT,
      ${beforeStr}::JSONB,
      ${afterStr}::JSONB,
      ${ipAddress}::TEXT
    )
  `;
  return { id };
}
