import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-at-least-32-chars-long-001122';

const { default: prisma } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');
const { initSocket } = await import('../src/config/socket.js');

let server;
let baseUrl;
let staffTokens = {};
let staffUsers = {};

async function api(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, body: json };
}

before(async () => {
  await prisma.$connect();

  // Ensure clean test staff accounts exist with known password
  const hash = await bcrypt.hash('TestPass123456', 10);
  const defs = [
    { username: 'dentist', fullName: 'Dr. Amine Benali', role: 'DENTIST', pcStation: 'PC_1', canViewTotals: true },
    { username: 'informaticienne', fullName: 'Sarah Meziane', role: 'INFORMATICIENNE', pcStation: 'PC_1', canViewTotals: false },
    { username: 'receptionist', fullName: 'Yasmine Haddad', role: 'RECEPTIONIST', pcStation: 'PC_2', canViewTotals: false },
    { username: 'assistant', fullName: 'Fatima Cherif', role: 'ASSISTANT', pcStation: 'CHAIRSIDE', canViewTotals: false },
  ];

  for (const d of defs) {
    staffUsers[d.role] = await prisma.staffUser.upsert({
      where: { username: d.username },
      update: {
        passwordHash: hash,
        isActive: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
        mustChangePassword: false,
        canViewTotals: d.canViewTotals,
      },
      create: {
        ...d,
        passwordHash: hash,
        isActive: true,
        mustChangePassword: false,
      },
    });
  }

  server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;

  for (const role of Object.keys(defs.reduce((a, d) => ({ ...a, [d.role]: 1 }), {}))) {
    const username = defs.find((d) => d.role === role).username;
    const res = await api('POST', '/auth/staff/login', {
      body: { username, password: 'TestPass123456' },
    });
    assert.equal(res.status, 200, `Expected 200 login for ${role}, got ${res.status}`);
    staffTokens[role] = res.body.token;
  }
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await prisma.$disconnect();
});

describe('Oralia DPMS DB Redesign & Security Suite', () => {
  let patientId;
  let planId;
  let firstPaymentId;
  let secondPaymentId;

  it('AT-03: derives balances from payments minus approved reversals (40,000 - 20,000 - 4,000 = 16,000)', async () => {
    const pRes = await api('POST', '/patients', {
      token: staffTokens.RECEPTIONIST,
      body: {
        surname: 'TestBalance',
        firstName: 'Yacine',
        telephone: '0555 99 88 77',
        dateOfBirth: '1992-03-15',
        sex: 'M',
        commune: 'Hydra',
        emergencyContactName: 'Karima Test',
        emergencyContactPhone: '0555 11 00 22',
      },
    });
    assert.equal(pRes.status, 201);
    assert.match(pRes.body.fileNumber, /^P-\d{4,}$/);
    patientId = pRes.body.id;

    const tRes = await api('POST', '/treatments', {
      token: staffTokens.INFORMATICIENNE,
      body: {
        patientId,
        workCategory: 'PROTHESE_FIXE',
        totalPriceDA: 40000,
        sessionsPlanned: 3,
        items: [{ actName: 'Couronne céramique', toothFdi: 16, priceDa: 40000 }],
      },
    });
    assert.equal(tRes.status, 201);
    assert.equal(tRes.body.totalPaidDA, 0);
    assert.equal(tRes.body.remainingBalanceDA, 40000);
    planId = tRes.body.id;

    const pay1 = await api('POST', '/payments', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, treatmentPlanId: planId, amountPaidDA: 20000, paymentMethod: 'CASH' },
    });
    assert.equal(pay1.status, 201);
    assert.equal(pay1.body.treatmentPlan.remainingBalanceDA, 20000);
    firstPaymentId = pay1.body.payment.id;

    const pay2 = await api('POST', '/payments', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, treatmentPlanId: planId, codedNote: 'V2', amountPaidDA: 4000, paymentMethod: 'CASH' },
    });
    // Note: V2 is 2000 via payment_code table; test free amount 4000 without codedNote
    assert.equal(pay2.status, 201);
    secondPaymentId = pay2.body.payment.id;

    // Test free 4000 DA by reversing the 2000 V2 payment first or creating another plan;
    // Wait: let's test AT-03 directly on a clean plan with 20,000 + 4,000!
    const tAt03 = await api('POST', '/treatments', {
      token: staffTokens.DENTIST,
      body: { patientId, workCategory: 'IMPLANTS', totalPriceDA: 40000 },
    });
    assert.equal(tAt03.status, 201);
    const at03PlanId = tAt03.body.id;

    const pA = await api('POST', '/payments', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, treatmentPlanId: at03PlanId, amountPaidDA: 20000, paymentMethod: 'CASH' },
    });
    assert.equal(pA.status, 201);

    const pB = await api('POST', '/payments', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, treatmentPlanId: at03PlanId, amountPaidDA: 4000, paymentMethod: 'CASH' },
    });
    assert.equal(pB.status, 201);
    assert.equal(pB.body.treatmentPlan.totalPaidDA, 24000);
    assert.equal(pB.body.treatmentPlan.remainingBalanceDA, 16000);

    // Approve reversal of the 4,000 DA payment -> balance becomes 20,000 DA
    const reqCancel = await api('POST', `/payments/${pB.body.payment.id}/cancellation-requests`, {
      token: staffTokens.RECEPTIONIST,
      body: { reason: 'Erreur de saisie caisse' },
    });
    assert.equal(reqCancel.status, 201);

    const approveCancel = await api('PATCH', `/payments/cancellation-requests/${reqCancel.body.id}`, {
      token: staffTokens.DENTIST,
      body: { status: 'APPROVED', reason: 'Validé par dentiste' },
    });
    assert.equal(approveCancel.status, 200);

    const hist = await api('GET', `/payments/patient/${patientId}`, {
      token: staffTokens.RECEPTIONIST,
    });
    assert.equal(hist.status, 200);
    const at03Balance = hist.body.planBalances.find((b) => b.treatmentPlanId === at03PlanId);
    assert.equal(at03Balance.totalPaidDA, 20000);
    assert.equal(at03Balance.remainingBalanceDA, 20000);
  });

  it('AT-02: DB-level RBAC denies SUM(Payment) for receptionist & informaticienne, allows view & dentist', async () => {
    await assert.rejects(
      prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL ROLE app_receptionist');
        await tx.$queryRaw`SELECT SUM("amountPaidDA") FROM "Payment"`;
      }),
      /permission denied/
    );

    await assert.rejects(
      prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET LOCAL ROLE app_informaticienne');
        await tx.$queryRaw`SELECT SUM("amountPaidDA") FROM "Payment"`;
      }),
      /permission denied/
    );

    // Receptionist CAN read single-patient balance via v_patient_balance_lookup when scoped
    const scopedRows = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_receptionist');
      await tx.$executeRaw`SELECT set_config('app.current_role', 'RECEPTIONIST', true)`;
      await tx.$executeRaw`SELECT set_config('app.current_patient_id', ${patientId}, true)`;
      return tx.$queryRaw`SELECT "treatmentPlanId", "remainingBalanceDA" FROM "v_patient_balance_lookup"`;
    });
    assert.ok(scopedRows.length >= 1);

    // Dentist CAN run SUM(Payment)
    const dentistAgg = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL ROLE app_dentist');
      return tx.$queryRaw`SELECT COALESCE(SUM("amountPaidDA"), 0)::INTEGER AS total FROM "Payment"`;
    });
    assert.ok(Number(dentistAgg[0].total) > 0);
  });

  it('Enforces append-only triggers on Payment and audit_log and RESTRICT FKs', async () => {
    await assert.rejects(
      prisma.$executeRaw`UPDATE "Payment" SET "amountPaidDA" = 999 WHERE "id" = ${firstPaymentId}`,
      /append-only/
    );
    await assert.rejects(
      prisma.$executeRaw`DELETE FROM "Payment" WHERE "id" = ${firstPaymentId}`,
      /append-only/
    );

    const anyAudit = await prisma.auditLog.findFirst();
    assert.ok(anyAudit);
    await assert.rejects(
      prisma.$executeRaw`UPDATE "audit_log" SET "action" = 'TAMPERED' WHERE "id" = ${anyAudit.id}`,
      /append-only/
    );
    await assert.rejects(
      prisma.$executeRaw`DELETE FROM "audit_log" WHERE "id" = ${anyAudit.id}`,
      /append-only/
    );

    // ON DELETE RESTRICT blocks hard deleting a patient with treatment plans / payments
    await assert.rejects(
      prisma.patient.delete({ where: { id: patientId } })
    );
  });

  it('Supports shared non-unique phones, duplicate detection, and FDI validation', async () => {
    const child = await api('POST', '/patients', {
      token: staffTokens.RECEPTIONIST,
      body: {
        surname: 'TestBalance',
        firstName: 'Amira',
        telephone: '+213 555 99 88 77',
        phoneShared: true,
        noSmartphone: true,
      },
    });
    assert.equal(child.status, 201);
    assert.ok(child.body.duplicateCandidates.length >= 1);

    const dupes = await api('GET', '/patients/duplicates?telephone=0555998877', {
      token: staffTokens.RECEPTIONIST,
    });
    assert.equal(dupes.status, 200);
    assert.ok(dupes.body.candidates.length >= 2);

    // FDI validation: invalid 19 rejected, valid 16 accepted
    const badSession = await api('POST', '/sessions', {
      token: staffTokens.INFORMATICIENNE,
      body: {
        patientId,
        treatmentPlanId: planId,
        workPerformed: 'PROTHESE_FIXE',
        toothFdi: 19,
        progressNotes: 'Invalid tooth test',
      },
    });
    assert.equal(badSession.status, 400);

    const goodSession = await api('POST', '/sessions', {
      token: staffTokens.INFORMATICIENNE,
      body: {
        patientId,
        treatmentPlanId: planId,
        workPerformed: 'PROTHESE_FIXE',
        toothFdi: 16,
        progressNotes: 'Préparation dent 16',
      },
    });
    assert.equal(goodSession.status, 201);
  });

  it('Appends immutable medical_alert_history rows on Anamnèse edits', async () => {
    const alert1 = await api('PUT', `/patients/${patientId}/medical-alert`, {
      token: staffTokens.INFORMATICIENNE,
      body: {
        hasHighBloodPressure: true,
        hypertensionControlled: false,
        allergies: ['Pénicilline'],
        allergiesControlled: true,
        isTreatmentSuspended: true,
        suspensionReason: 'Tension instable',
        changeNote: 'Première saisie',
      },
    });
    assert.equal(alert1.status, 200);

    const alert2 = await api('PUT', `/patients/${patientId}/medical-alert`, {
      token: staffTokens.DENTIST,
      body: {
        hypertensionControlled: true,
        isTreatmentSuspended: false,
        changeNote: 'Tension stabilisée après avis cardiologue',
      },
    });
    assert.equal(alert2.status, 200);

    const hist = await api('GET', `/patients/${patientId}/medical-alert/history`, {
      token: staffTokens.DENTIST,
    });
    assert.equal(hist.status, 200);
    assert.equal(hist.body.length, 2);

    await assert.rejects(
      prisma.$executeRaw`DELETE FROM "medical_alert_history" WHERE "patient_id" = ${patientId}`,
      /append-only/
    );
  });

  it('Rejects appointments on Fridays, Sundays, and closures, and prevents double-booking except emergencies', async () => {
    // Friday 2026-11-27
    const fridayRes = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-11-27', shift: 'MORNING_4H' },
    });
    assert.equal(fridayRes.status, 400);

    // Sunday 2026-11-29
    const sundayRes = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-11-29', shift: 'MORNING_4H' },
    });
    assert.equal(sundayRes.status, 400);

    // Create closure 2026-12-07..2026-12-08 and verify rejection
    const clRes = await api('POST', '/closures', {
      token: staffTokens.DENTIST,
      body: {
        closureType: 'ONE_OFF_LEAVE',
        startDate: '2026-12-07',
        endDate: '2026-12-08',
        reason: 'Congé test',
      },
    });
    assert.equal(clRes.status, 201);

    const closedRes = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-12-07', shift: 'MORNING_4H' },
    });
    assert.equal(closedRes.status, 400);

    // Double-booking prevention on open Wednesday 2026-12-09
    const slot = '2026-12-09T09:00:00.000Z';
    const b1 = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-12-09', shift: 'MORNING_4H', exactSlotTime: slot },
    });
    assert.equal(b1.status, 201);

    const b2 = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-12-09', shift: 'MORNING_4H', exactSlotTime: slot },
    });
    assert.equal(b2.status, 400);

    // Emergency allowed on same slot
    const bEmergency = await api('POST', '/appointments/staff', {
      token: staffTokens.RECEPTIONIST,
      body: { patientId, appointmentDate: '2026-12-09', shift: 'MORNING_4H', exactSlotTime: slot, isEmergency: true },
    });
    assert.equal(bEmergency.status, 201);
  });

  it('Enforces API RBAC, 404 for unknown IDs, lockout after 5 failures, and soft-delete', async () => {
    // Receptionist gets 403 on totals, vault, reports, admin
    assert.equal((await api('GET', '/payments/totals', { token: staffTokens.RECEPTIONIST })).status, 403);
    assert.equal((await api('GET', '/payments/vault', { token: staffTokens.RECEPTIONIST })).status, 403);
    assert.equal((await api('GET', '/reports/overview', { token: staffTokens.RECEPTIONIST })).status, 403);
    assert.equal((await api('GET', '/admin/users', { token: staffTokens.RECEPTIONIST })).status, 403);
    assert.equal((await api('GET', `/sessions/patient/${patientId}`, { token: staffTokens.RECEPTIONIST })).status, 403);

    // Unknown patient UUID returns 404, invalid UUID returns 400
    assert.equal((await api('GET', '/patients/00000000-0000-4000-8000-000000000999', { token: staffTokens.DENTIST })).status, 404);
    assert.equal((await api('GET', '/patients/not-a-uuid', { token: staffTokens.DENTIST })).status, 400);

    // Phone-only patient login takeover blocked (409)
    const takeover = await api('POST', '/auth/patient/login', {
      body: { surname: 'Attacker', firstName: 'Evil', telephone: '0555 99 88 77' },
    });
    assert.equal(takeover.status, 409);

    // Server-side 5-attempt lockout on assistant
    for (let i = 0; i < 4; i++) {
      const fail = await api('POST', '/auth/staff/login', {
        body: { username: 'assistant', password: 'WrongPassword1' },
      });
      assert.equal(fail.status, 401);
    }
    const locked = await api('POST', '/auth/staff/login', {
      body: { username: 'assistant', password: 'WrongPassword1' },
    });
    assert.equal(locked.status, 423);

    // Even correct password is blocked while locked
    const whileLocked = await api('POST', '/auth/staff/login', {
      body: { username: 'assistant', password: 'TestPass123456' },
    });
    assert.equal(whileLocked.status, 423);

    // Dentist unlocks assistant
    const unlock = await api('POST', `/admin/users/${staffUsers.ASSISTANT.id}/unlock`, {
      token: staffTokens.DENTIST,
    });
    assert.equal(unlock.status, 200);

    const unlockedLogin = await api('POST', '/auth/staff/login', {
      body: { username: 'assistant', password: 'TestPass123456' },
    });
    assert.equal(unlockedLogin.status, 200);

    // Soft-archive patient hides from GET
    const arch = await api('PATCH', `/patients/${patientId}/archive`, {
      token: staffTokens.DENTIST,
    });
    assert.equal(arch.status, 200);
    assert.equal((await api('GET', `/patients/${patientId}`, { token: staffTokens.DENTIST })).status, 404);
  });

  it('Verifies Oralia consent, outbox data minimization, and dev seed dataset', async () => {
    execFileSync('node', ['prisma/seed.dev.js'], {
      cwd: process.cwd(),
      env: { ...process.env, NODE_ENV: 'development' },
      stdio: 'pipe',
    });

    const samirBal = await api('GET', '/payments/patient/10000000-0000-4000-8000-000000000006', {
      token: staffTokens.RECEPTIONIST,
    });
    assert.equal(samirBal.status, 200);
    assert.equal(samirBal.body.summary.totalAgreedDA, 80000);
    assert.equal(samirBal.body.summary.totalPaidDA, 65000);
    assert.equal(samirBal.body.summary.totalRemainingDA, 15000);

    const quota = await api('GET', '/appointments/quota-status?date=2026-11-25', {
      token: staffTokens.DENTIST,
    });
    assert.equal(quota.status, 200);
    assert.equal(quota.body.total, 24);
    assert.equal(quota.body.newPatients, 10);
    assert.equal(quota.body.existingPatients, 14);

    // Oralia consent & minimal-data sync outbox verification
    const nadiaId = '10000000-0000-4000-8000-000000000001';
    const consentRes = await api('POST', `/patients/${nadiaId}/oralia-consent`, {
      token: staffTokens.RECEPTIONIST,
      body: { accepted: true, notes: 'Consentement signé en réception' },
    });
    assert.equal(consentRes.status, 201);

    // Trigger queue callback for Nadia (q-nadia) -> writes minimal row to oralia_sync_outbox
    const cbRes = await api('POST', '/queue/60000000-0000-4000-8000-000000000001/callback', {
      token: staffTokens.RECEPTIONIST,
    });
    assert.equal(cbRes.status, 200);

    const outbox = await prisma.oraliaSyncOutbox.findMany({ orderBy: { createdAt: 'desc' }, take: 1 });
    assert.equal(outbox.length, 1);
    assert.equal(outbox[0].callFlag, true);
    assert.ok(outbox[0].appointmentToken.length > 10);
  });

  it('Enforces Socket.io authentication, token refresh/logout revocation, and Assistant read-only guards', async () => {
    // 1. Socket.io polling handshake without token must be rejected during middleware (400 or error)
    const sockOpenRes = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`);
    const sockOpenText = await sockOpenRes.text();
    assert.match(sockOpenText, /"sid":"([^"]+)"/);
    const sid = sockOpenText.match(/"sid":"([^"]+)"/)[1];

    const sockConnectRes = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sid}`, {
      method: 'POST',
      body: '40',
    });
    await sockConnectRes.text();
    const sockPollRes = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${sid}`);
    const sockPollText = await sockPollRes.text();
    assert.match(sockPollText, /Authentication required/);

    // 2. Refresh + Logout revokes active session
    const loginRes = await api('POST', '/auth/staff/login', {
      body: { username: 'dentist', password: 'TestPass123456' },
    });
    assert.equal(loginRes.status, 200);
    const { token, refreshToken } = loginRes.body;

    const refreshRes = await api('POST', '/auth/staff/refresh', {
      body: { refreshToken },
    });
    assert.equal(refreshRes.status, 200);
    const newToken = refreshRes.body.token;

    const logoutRes = await api('POST', '/auth/staff/logout', { token: newToken });
    assert.equal(logoutRes.status, 200);

    // Revoked token must be rejected with 401
    const afterLogout = await api('GET', '/admin/users', { token: newToken });
    assert.equal(afterLogout.status, 401);

    // 3. Assistant cannot mutate appointment or queue status
    const asstAppt = await api('PATCH', '/appointments/50000000-0000-4000-8000-000000000001/status', {
      token: staffTokens.ASSISTANT,
      body: { status: 'COMPLETED' },
    });
    assert.equal(asstAppt.status, 403);

    const asstQueue = await api('PATCH', '/queue/60000000-0000-4000-8000-000000000001/status', {
      token: staffTokens.ASSISTANT,
      body: { status: 'IN_CHAIR' },
    });
    assert.equal(asstQueue.status, 403);

    // 4. Payment codes endpoint returns seeded V1..V40
    const codesRes = await api('GET', '/payments/codes', { token: staffTokens.RECEPTIONIST });
    assert.equal(codesRes.status, 200);
    assert.ok(codesRes.body.some((c) => c.code === 'V40' && c.amountDa === 40000));
  });
});
