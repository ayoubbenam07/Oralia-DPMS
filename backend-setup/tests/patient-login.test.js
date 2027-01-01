import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-jwt-secret-at-least-32-chars-long-001122';

const { default: prisma } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');

let server;
let baseUrl;
const createdPatientIds = [];

async function postLogin(body) {
  const res = await fetch(`${baseUrl}/api/v1/auth/patient/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return {
    status: res.status,
    body: text ? JSON.parse(text) : null,
  };
}

function assertLoginResponseShape(body) {
  assert.equal(typeof body.token, 'string');
  assert.ok(body.token.length > 20);
  assert.equal(typeof body.isNewlyCreated, 'boolean');
  assert.ok(body.patient && typeof body.patient === 'object');
  assert.deepEqual(
    Object.keys(body.patient).sort(),
    ['fileNumber', 'firstName', 'id', 'isNewPatient', 'surname', 'telephone']
  );
  assert.equal(typeof body.patient.id, 'string');
  assert.equal(typeof body.patient.isNewPatient, 'boolean');
}

describe('Mobile Patient Login (POST /api/v1/auth/patient/login)', () => {
  before(async () => {
    await prisma.$connect();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (createdPatientIds.length > 0) {
      await prisma.patient.deleteMany({
        where: { id: { in: createdPatientIds } },
      });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await prisma.$disconnect();
  });

  it('registers an unknown patient (201) and preserves mobile response shape', async () => {
    const phone = `0559${Date.now().toString().slice(-6)}`;
    const res = await postLogin({
      firstName: 'Yanis',
      surname: 'Kaci',
      telephone: phone,
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.isNewlyCreated, true);
    assert.equal(res.body.patient.firstName, 'Yanis');
    assert.equal(res.body.patient.surname, 'Kaci');
    assert.equal(res.body.patient.telephone, phone);
    assert.equal(res.body.patient.isNewPatient, true);
    assert.match(res.body.patient.fileNumber, /^P-\d{4,}$/);
    assertLoginResponseShape(res.body);

    createdPatientIds.push(res.body.patient.id);
  });

  it('logs in an existing patient with a unique phone (200) and normalizes +213', async () => {
    const suffix = Date.now().toString().slice(-6);
    const created = await prisma.patient.create({
      data: {
        firstName: 'Lina',
        surname: 'Mansouri',
        telephone: `0661${suffix}`,
        normalizedPhone: `0661${suffix}`,
        isNewPatient: false,
        appAccountActivated: false,
      },
    });
    createdPatientIds.push(created.id);

    const res = await postLogin({
      firstName: ' lina ',
      surname: ' MANSOURI ',
      telephone: `+213 661 ${suffix}`,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.isNewlyCreated, false);
    assert.equal(res.body.patient.id, created.id);
    assert.equal(res.body.patient.isNewPatient, false);
    assertLoginResponseShape(res.body);
  });

  it('supports shared phone numbers for multiple active patients and rejects mismatched identity (409)', async () => {
    const suffix = (Date.now() + 1).toString().slice(-6);
    const sharedPhone = `0771${suffix}`;

    const p1 = await prisma.patient.create({
      data: {
        firstName: 'Amine',
        surname: 'Brahimi',
        telephone: sharedPhone,
        normalizedPhone: sharedPhone,
        phoneShared: true,
        appAccountActivated: true,
      },
    });
    const p2 = await prisma.patient.create({
      data: {
        firstName: 'Meriem',
        surname: 'Brahimi',
        telephone: sharedPhone,
        normalizedPhone: sharedPhone,
        phoneShared: true,
        appAccountActivated: true,
      },
    });
    createdPatientIds.push(p1.id, p2.id);

    const res1 = await postLogin({
      firstName: 'Amine',
      surname: 'Brahimi',
      telephone: sharedPhone,
    });
    assert.equal(res1.status, 200);
    assert.equal(res1.body.patient.id, p1.id);
    assertLoginResponseShape(res1.body);

    const res2 = await postLogin({
      firstName: 'Meriem',
      surname: 'Brahimi',
      telephone: sharedPhone,
    });
    assert.equal(res2.status, 200);
    assert.equal(res2.body.patient.id, p2.id);
    assertLoginResponseShape(res2.body);

    const resMismatch = await postLogin({
      firstName: 'Intruder',
      surname: 'Other',
      telephone: sharedPhone,
    });
    assert.equal(resMismatch.status, 409);
    assert.equal(typeof resMismatch.body.error, 'string');
    assert.ok(resMismatch.body.error.length > 0);
  });

  it('ignores archived patients for active matching and rejects archived dossier login (404)', async () => {
    const suffix = (Date.now() + 2).toString().slice(-6);
    const phone = `0552${suffix}`;

    const archived = await prisma.patient.create({
      data: {
        firstName: 'Samir',
        surname: 'Ziane',
        telephone: phone,
        normalizedPhone: phone,
        isArchived: true,
        status: 'ARCHIVED',
      },
    });
    const activeRelative = await prisma.patient.create({
      data: {
        firstName: 'Nadia',
        surname: 'Ziane',
        telephone: phone,
        normalizedPhone: phone,
        phoneShared: true,
        isArchived: false,
        status: 'ACTIVE',
      },
    });
    createdPatientIds.push(archived.id, activeRelative.id);

    const archivedRes = await postLogin({
      firstName: 'Samir',
      surname: 'Ziane',
      telephone: phone,
    });
    assert.equal(archivedRes.status, 404);
    assert.equal(typeof archivedRes.body.error, 'string');

    const activeRes = await postLogin({
      firstName: 'Nadia',
      surname: 'Ziane',
      telephone: phone,
    });
    assert.equal(activeRes.status, 200);
    assert.equal(activeRes.body.patient.id, activeRelative.id);
    assertLoginResponseShape(activeRes.body);
  });

  it('rejects non-digit phone payloads with 400 instead of 500', async () => {
    const res = await postLogin({
      firstName: 'Test',
      surname: 'User',
      telephone: '--------',
    });
    assert.equal(res.status, 400);
    assert.equal(typeof res.body.error, 'string');
  });
});
