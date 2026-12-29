import bcrypt from 'bcryptjs';
import prisma from '../src/config/db.js';
import { normalizePhone } from '../src/utils/dental.util.js';

/**
 * Dev-only realistic clinic dataset seed (never run in production).
 * Dataset:
 * - Date: Wednesday 25/11/2026
 * - 24 appointments (10 new / 14 existing)
 * - Queue: Nadia Mansouri -> Lina Boudiaf -> Amine Hamidi (STEPPED_OUT / Sorti) -> Sofia Amrani -> Mehdi Aït Ali -> Samir Mekki
 * - Chairside: Rachid Kaci (IN_CHAIR / au fauteuil)
 * - Karim Benali: suspended, allergy pénicilline, last visit 12/05/2026, plan Implants 120 000 DA, 60 000 DA paid
 * - Samir Mekki: payments 40 000 (V40) + 10 000 + 5 000 + 10 000 = 65 000 DA of 80 000 DA
 * - Closures: Fridays & Sundays + leave 30/11–03/12/2026
 * - Four staff accounts with roles
 */

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed.dev.js is strictly forbidden in production');
  }

  const devPassword = process.env.SEED_DEV_PASSWORD || 'OraliaDev2026!';
  const passwordHash = await bcrypt.hash(devPassword, 10);

  console.log('🌱 Seeding Oralia dev clinic dataset (2026-11-25)...');

  // 1. Staff accounts
  const staffDefs = [
    { fullName: 'Dr. Amine Benali', username: 'dentist', role: 'DENTIST', pcStation: 'PC_1_DENTIST', canViewTotals: true },
    { fullName: 'Sarah Meziane', username: 'informaticienne', role: 'INFORMATICIENNE', pcStation: 'PC_1_INFORMATICIENNE', canViewTotals: false },
    { fullName: 'Yasmine Haddad', username: 'receptionist', role: 'RECEPTIONIST', pcStation: 'PC_2_RECEPTIONIST', canViewTotals: false },
    { fullName: 'Fatima Cherif', username: 'assistant', role: 'ASSISTANT', pcStation: 'CHAIRSIDE_ASSISTANT', canViewTotals: false },
  ];

  const staff = {};
  for (const s of staffDefs) {
    staff[s.role] = await prisma.staffUser.upsert({
      where: { username: s.username },
      update: { fullName: s.fullName, role: s.role, pcStation: s.pcStation, isActive: true, canViewTotals: s.canViewTotals },
      create: { ...s, passwordHash, isActive: true, mustChangePassword: false },
    });
  }

  // 2. Payment codes & Closures (Fridays/Sundays + 30/11–03/12/2026 leave)
  const codes = [
    { code: 'V1', amountDa: 1000, label: 'Versement 1 000 DA' },
    { code: 'V2', amountDa: 2000, label: 'Versement 2 000 DA' },
    { code: 'V5', amountDa: 5000, label: 'Versement 5 000 DA' },
    { code: 'V10', amountDa: 10000, label: 'Versement 10 000 DA' },
    { code: 'V40', amountDa: 40000, label: 'Versement 40 000 DA' },
  ];
  for (const c of codes) {
    await prisma.paymentCode.upsert({ where: { code: c.code }, update: c, create: c });
  }

  await prisma.clinicClosure.upsert({
    where: { id: 'weekly-closure-friday' },
    update: { isActive: true },
    create: { id: 'weekly-closure-friday', closureType: 'WEEKLY_RULE', dayOfWeek: 5, reason: 'Fermeture hebdomadaire (Vendredi)', isActive: true },
  });
  await prisma.clinicClosure.upsert({
    where: { id: 'weekly-closure-sunday' },
    update: { isActive: true },
    create: { id: 'weekly-closure-sunday', closureType: 'WEEKLY_RULE', dayOfWeek: 0, reason: 'Fermeture hebdomadaire (Dimanche)', isActive: true },
  });
  await prisma.clinicClosure.upsert({
    where: { id: 'dev-leave-nov-dec-2026' },
    update: {
      startDate: new Date('2026-11-30T00:00:00.000Z'),
      endDate: new Date('2026-12-03T00:00:00.000Z'),
      reason: 'Congé du praticien (30/11 – 03/12/2026)',
      isActive: true,
    },
    create: {
      id: 'dev-leave-nov-dec-2026',
      closureType: 'ONE_OFF_LEAVE',
      startDate: new Date('2026-11-30T00:00:00.000Z'),
      endDate: new Date('2026-12-03T00:00:00.000Z'),
      reason: 'Congé du praticien (30/11 – 03/12/2026)',
      isActive: true,
      createdById: staff.DENTIST.id,
    },
  });

  // 3. Key patients + extra patients to total 24 appointments (10 new / 14 existing)
  const targetDay = new Date('2026-11-25T00:00:00.000Z');
  const namedPatients = [
    { id: '10000000-0000-4000-8000-000000000001', fileNumber: 'P-0128', surname: 'Mansouri', firstName: 'Nadia', telephone: '0661 98 76 54', isNewPatient: true, sex: 'F', commune: 'Hydra', dob: '1993-04-12' },
    { id: '10000000-0000-4000-8000-000000000002', fileNumber: 'P-0092', surname: 'Boudiaf', firstName: 'Lina', telephone: '0551 44 19 82', isNewPatient: false, sex: 'F', commune: 'El Biar', dob: '1990-08-21' },
    { id: '10000000-0000-4000-8000-000000000003', fileNumber: 'P-0071', surname: 'Hamidi', firstName: 'Amine', telephone: '0550 23 61 14', isNewPatient: false, sex: 'M', commune: 'Kouba', dob: '1986-02-05' },
    { id: '10000000-0000-4000-8000-000000000004', fileNumber: 'P-0064', surname: 'Amrani', firstName: 'Sofia', telephone: '0770 88 12 45', isNewPatient: false, sex: 'F', commune: 'Bab Ezzouar', dob: '1997-11-09' },
    { id: '10000000-0000-4000-8000-000000000005', fileNumber: 'P-0058', surname: 'Aït Ali', firstName: 'Mehdi', telephone: '0662 11 90 33', isNewPatient: false, sex: 'M', commune: 'Cheraga', dob: '1982-06-19' },
    { id: '10000000-0000-4000-8000-000000000006', fileNumber: 'P-0049', surname: 'Mekki', firstName: 'Samir', telephone: '0554 76 30 09', isNewPatient: false, sex: 'M', commune: 'Bir Mourad Raïs', dob: '1978-03-14' },
    { id: '10000000-0000-4000-8000-000000000007', fileNumber: 'P-0042', surname: 'Kaci', firstName: 'Rachid', telephone: '0552 31 44 10', isNewPatient: false, sex: 'M', commune: 'Bouzaréah', dob: '1980-09-02' },
    { id: '10000000-0000-4000-8000-000000000008', fileNumber: 'P-0024', surname: 'Benali', firstName: 'Karim', telephone: '0555 12 34 56', isNewPatient: false, sex: 'M', commune: 'Alger Centre', dob: '1974-01-27', hasRiskAlert: true },
  ];

  // Add 17 more patients so we have 9 additional new + 8 additional existing = 25 patients (24 appointments on 25/11/2026 + Karim Benali historical)
  for (let i = 1; i <= 17; i++) {
    const isNew = i <= 9; // + Nadia = 10 new appointments
    const num = String(i + 8).padStart(2, '0');
    namedPatients.push({
      id: `10000000-0000-4000-8000-0000000000${num}`,
      fileNumber: `P-${String(200 + i).padStart(4, '0')}`,
      surname: isNew ? `Nouveau${i}` : `Suivi${i}`,
      firstName: `Patient${i}`,
      telephone: `0559 00 00 ${num}`,
      isNewPatient: isNew,
      sex: i % 2 === 0 ? 'F' : 'M',
      commune: 'Alger Centre',
      dob: '1991-05-15',
    });
  }

  for (const p of namedPatients) {
    await prisma.patient.upsert({
      where: { id: p.id },
      update: {
        surname: p.surname,
        firstName: p.firstName,
        telephone: p.telephone,
        normalizedPhone: normalizePhone(p.telephone),
        isNewPatient: p.isNewPatient,
        hasRiskAlert: Boolean(p.hasRiskAlert),
        sex: p.sex,
        commune: p.commune,
        dateOfBirth: new Date(`${p.dob}T00:00:00.000Z`),
      },
      create: {
        id: p.id,
        fileNumber: p.fileNumber,
        surname: p.surname,
        firstName: p.firstName,
        telephone: p.telephone,
        normalizedPhone: normalizePhone(p.telephone),
        isNewPatient: p.isNewPatient,
        hasRiskAlert: Boolean(p.hasRiskAlert),
        sex: p.sex,
        commune: p.commune,
        dateOfBirth: new Date(`${p.dob}T00:00:00.000Z`),
      },
    });
  }

  // 4. Karim Benali: suspended, allergy pénicilline, last visit 12/05/2026, Implants 120 000 DA (60 000 paid)
  const karimId = '10000000-0000-4000-8000-000000000008';
  const karimAlert = await prisma.medicalAlert.upsert({
    where: { patientId: karimId },
    update: {
      hasHighBloodPressure: true,
      hypertensionControlled: false,
      allergies: ['Pénicilline'],
      allergiesControlled: true,
      isTreatmentSuspended: true,
      suspensionReason: 'Allergie pénicilline & HTA non stabilisée — avis cardiologue requis',
      suspendedById: staff.DENTIST.id,
      suspendedAt: new Date('2026-05-12T10:00:00.000Z'),
      enteredById: staff.INFORMATICIENNE.id,
    },
    create: {
      patientId: karimId,
      hasHighBloodPressure: true,
      hypertensionControlled: false,
      allergies: ['Pénicilline'],
      allergiesControlled: true,
      isTreatmentSuspended: true,
      suspensionReason: 'Allergie pénicilline & HTA non stabilisée — avis cardiologue requis',
      suspendedById: staff.DENTIST.id,
      suspendedAt: new Date('2026-05-12T10:00:00.000Z'),
      enteredById: staff.INFORMATICIENNE.id,
    },
  });

  const existingKarimHist = await prisma.medicalAlertHistory.count({ where: { patientId: karimId } });
  if (existingKarimHist === 0) {
    await prisma.medicalAlertHistory.create({
      data: {
        medicalAlertId: karimAlert.id,
        patientId: karimId,
        hasHighBloodPressure: true,
        hypertensionControlled: false,
        allergies: ['Pénicilline'],
        allergiesControlled: true,
        isTreatmentSuspended: true,
        suspensionReason: karimAlert.suspensionReason,
        suspendedById: staff.DENTIST.id,
        suspendedAt: karimAlert.suspendedAt,
        recordedById: staff.INFORMATICIENNE.id,
        changeNote: 'Initialisation anamnèse',
        recordedAt: new Date('2026-05-12T10:00:00.000Z'),
      },
    });
  }

  const karimPlanId = '20000000-0000-4000-8000-000000000008';
  await prisma.treatmentPlan.upsert({
    where: { id: karimPlanId },
    update: { totalPriceDA: 120000, sessionsPlanned: 5, sessionsDone: 2 },
    create: {
      id: karimPlanId,
      patientId: karimId,
      workCategory: 'IMPLANTS',
      oralProposalNotes: 'Implants secteur 36-37',
      progressSummary: 'Séance 2 sur 5 (suspendu)',
      sessionsPlanned: 5,
      sessionsDone: 2,
      totalPriceDA: 120000,
      startDate: new Date('2026-03-10T09:00:00.000Z'),
    },
  });

  const karimSessionId = '30000000-0000-4000-8000-000000000008';
  await prisma.clinicalSession.upsert({
    where: { id: karimSessionId },
    update: {},
    create: {
      id: karimSessionId,
      patientId: karimId,
      treatmentPlanId: karimPlanId,
      sessionDate: new Date('2026-05-12T09:30:00.000Z'),
      workPerformed: 'IMPLANTS',
      toothFdi: 36,
      progressNotes: 'Contrôle cicatrisation ; soins suspendus jusqu’à stabilisation HTA.',
      recordedById: staff.INFORMATICIENNE.id,
    },
  });

  const karimPayId = '40000000-0000-4000-8000-000000000008';
  const existingKarimPay = await prisma.payment.findUnique({ where: { id: karimPayId } });
  if (!existingKarimPay) {
    await prisma.payment.create({
      data: {
        id: karimPayId,
        patientId: karimId,
        treatmentPlanId: karimPlanId,
        clinicalSessionId: karimSessionId,
        amountPaidDA: 60000,
        paymentMethod: 'CASH',
        paymentDate: new Date('2026-03-10T10:00:00.000Z'),
        recordedById: staff.RECEPTIONIST.id,
      },
    });
  }

  // 5. Samir Mekki: Prothèse fixe 80 000 DA, payments 40 000 (V40) + 10 000 + 5 000 + 10 000 = 65 000 DA
  const samirId = '10000000-0000-4000-8000-000000000006';
  const samirPlanId = '20000000-0000-4000-8000-000000000006';
  await prisma.treatmentPlan.upsert({
    where: { id: samirPlanId },
    update: { totalPriceDA: 80000, sessionsPlanned: 4, sessionsDone: 3 },
    create: {
      id: samirPlanId,
      patientId: samirId,
      workCategory: 'PROTHESE_FIXE',
      oralProposalNotes: 'Bridge céramo-métallique 24-26',
      progressSummary: 'Séance 3 sur 4',
      sessionsPlanned: 4,
      sessionsDone: 3,
      totalPriceDA: 80000,
      startDate: new Date('2026-10-15T09:00:00.000Z'),
    },
  });

  const samirPayments = [
    { id: '40000000-0000-4000-8000-000000000061', amountPaidDA: 40000, codedNote: 'V40', paymentDate: '2026-10-15T10:00:00.000Z' },
    { id: '40000000-0000-4000-8000-000000000062', amountPaidDA: 10000, codedNote: 'V10', paymentDate: '2026-10-29T10:00:00.000Z' },
    { id: '40000000-0000-4000-8000-000000000063', amountPaidDA: 5000, codedNote: 'V5', paymentDate: '2026-11-11T10:00:00.000Z' },
    { id: '40000000-0000-4000-8000-000000000064', amountPaidDA: 10000, codedNote: 'V10', paymentDate: '2026-11-18T10:00:00.000Z' },
  ];
  for (const sp of samirPayments) {
    const exists = await prisma.payment.findUnique({ where: { id: sp.id } });
    if (!exists) {
      await prisma.payment.create({
        data: {
          id: sp.id,
          patientId: samirId,
          treatmentPlanId: samirPlanId,
          amountPaidDA: sp.amountPaidDA,
          codedNote: sp.codedNote,
          paymentMethod: 'CASH',
          paymentDate: new Date(sp.paymentDate),
          recordedById: staff.RECEPTIONIST.id,
        },
      });
    }
  }

  // 6. Rachid Kaci: hypertension alert + active plan tooth 16
  const rachidId = '10000000-0000-4000-8000-000000000007';
  await prisma.medicalAlert.upsert({
    where: { patientId: rachidId },
    update: { hasHighBloodPressure: true, hypertensionControlled: true, enteredById: staff.INFORMATICIENNE.id },
    create: { patientId: rachidId, hasHighBloodPressure: true, hypertensionControlled: true, enteredById: staff.INFORMATICIENNE.id },
  });
  await prisma.treatmentPlan.upsert({
    where: { id: '20000000-0000-4000-8000-000000000007' },
    update: { totalPriceDA: 16000, sessionsPlanned: 3, sessionsDone: 2 },
    create: {
      id: '20000000-0000-4000-8000-000000000007',
      patientId: rachidId,
      workCategory: 'SOINS_CONSERVATEURS',
      progressSummary: 'Séance 2 sur 3 · dent 16',
      sessionsPlanned: 3,
      sessionsDone: 2,
      totalPriceDA: 16000,
    },
  });

  // 7. 24 Appointments on Wednesday 25/11/2026 (10 new / 14 existing)
  const appointmentPatients = namedPatients.filter((p) => p.id !== karimId); // 24 patients
  for (let idx = 0; idx < appointmentPatients.length; idx++) {
    const p = appointmentPatients[idx];
    const apptId = `50000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`;
    const isMorning = idx < 14;
    const hour = isMorning ? 8 + Math.floor(idx / 3) : 13 + Math.floor((idx - 14) / 3);
    const minute = (idx % 3) * 20;
    const slotIso = `2026-11-25T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`;
    await prisma.appointment.upsert({
      where: { id: apptId },
      update: {
        appointmentDate: targetDay,
        shift: isMorning ? 'MORNING_4H' : 'AFTERNOON_3H',
        exactSlotTime: new Date(slotIso),
        isNewPatientSlot: p.isNewPatient,
      },
      create: {
        id: apptId,
        patientId: p.id,
        appointmentDate: targetDay,
        shift: isMorning ? 'MORNING_4H' : 'AFTERNOON_3H',
        exactSlotTime: new Date(slotIso),
        isNewPatientSlot: p.isNewPatient,
        status: idx < 7 ? 'CHECKED_IN' : 'BOOKED',
        progressNote: p.isNewPatient ? 'Première consultation' : 'Séance de suivi',
      },
    });
  }

  // 8. Live Queue on 25/11/2026:
  // Rachid Kaci (IN_CHAIR), then Nadia Mansouri -> Lina Boudiaf -> Amine Hamidi (STEPPED_OUT) -> Sofia Amrani -> Mehdi Aït Ali -> Samir Mekki
  const queueDefs = [
    { id: '60000000-0000-4000-8000-000000000000', patientId: rachidId, pos: 0, status: 'IN_CHAIR', isNew: false },
    { id: '60000000-0000-4000-8000-000000000001', patientId: '10000000-0000-4000-8000-000000000001', pos: 1, status: 'WAITING_IN_CLINIC', isNew: true },
    { id: '60000000-0000-4000-8000-000000000002', patientId: '10000000-0000-4000-8000-000000000002', pos: 2, status: 'WAITING_IN_CLINIC', isNew: false },
    { id: '60000000-0000-4000-8000-000000000003', patientId: '10000000-0000-4000-8000-000000000003', pos: 3, status: 'STEPPED_OUT', isNew: false },
    { id: '60000000-0000-4000-8000-000000000004', patientId: '10000000-0000-4000-8000-000000000004', pos: 4, status: 'WAITING_IN_CLINIC', isNew: false },
    { id: '60000000-0000-4000-8000-000000000005', patientId: '10000000-0000-4000-8000-000000000005', pos: 5, status: 'WAITING_IN_CLINIC', isNew: false },
    { id: '60000000-0000-4000-8000-000000000006', patientId: samirId, pos: 6, status: 'WAITING_IN_CLINIC', isNew: false },
  ];

  for (const q of queueDefs) {
    await prisma.waitingQueueItem.upsert({
      where: { id: q.id },
      update: { queueDate: targetDay, queuePosition: q.pos, status: q.status },
      create: {
        id: q.id,
        queueDate: targetDay,
        patientId: q.patientId,
        queuePosition: q.pos,
        status: q.status,
        isNewPatientPriority: q.isNew,
        estimatedDurationMins: 18,
      },
    });
  }

  console.log('✨ Dev dataset seeded: 24 appointments (10 new / 14 existing), queue, Karim Benali, Samir Mekki, closures, 4 staff.');
}

main()
  .catch((e) => {
    console.error('❌ Dev seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
