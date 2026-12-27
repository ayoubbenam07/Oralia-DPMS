import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/db.js';

async function main() {
  const isProd = process.env.NODE_ENV === 'production';
  const configuredPassword = process.env.SEED_INITIAL_PASSWORD;

  if (isProd && (!configuredPassword || configuredPassword.length < 12)) {
    throw new Error(
      'Refusing to seed default passwords in production. Set SEED_INITIAL_PASSWORD (>= 12 chars).'
    );
  }

  const devPassword = configuredPassword || 'Oralia2026!';
  const passwordHash = await bcrypt.hash(devPassword, 12);

  console.log('🌱 Starting Oralia base seeding...');

  const staffMembers = [
    {
      fullName: 'Dr. Amine Benali',
      username: 'dentist',
      passwordHash,
      role: 'DENTIST',
      pcStation: 'CABINET_DENTIST',
      isActive: true,
      canViewTotals: true,
      mustChangePassword: isProd,
    },
    {
      fullName: 'Sarah Meziane',
      username: 'informaticienne',
      passwordHash,
      role: 'INFORMATICIENNE',
      pcStation: 'PC_1_INFORMATICIENNE',
      isActive: true,
      canViewTotals: false,
      mustChangePassword: isProd,
    },
    {
      fullName: 'Yasmine Haddad',
      username: 'receptionist',
      passwordHash,
      role: 'RECEPTIONIST',
      pcStation: 'PC_2_RECEPTIONIST',
      isActive: true,
      canViewTotals: false,
      mustChangePassword: isProd,
    },
    {
      fullName: 'Fatima Cherif',
      username: 'assistant',
      passwordHash,
      role: 'ASSISTANT',
      pcStation: 'CHAIRSIDE_ASSISTANT',
      isActive: true,
      canViewTotals: false,
      mustChangePassword: isProd,
    },
  ];

  for (const staff of staffMembers) {
    const user = await prisma.staffUser.upsert({
      where: { username: staff.username },
      update: {
        fullName: staff.fullName,
        role: staff.role,
        pcStation: staff.pcStation,
        isActive: staff.isActive,
        canViewTotals: staff.canViewTotals,
      },
      create: staff,
    });
    console.log(`✅ Seeded staff user: ${user.fullName} (${user.role}) - login: ${user.username}`);
  }

  // Ensure weekly closure rules exist
  await prisma.clinicClosure.upsert({
    where: { id: 'weekly-closure-friday' },
    update: { isActive: true },
    create: {
      id: 'weekly-closure-friday',
      closureType: 'WEEKLY_RULE',
      dayOfWeek: 5,
      reason: 'Fermeture hebdomadaire (Vendredi)',
      isActive: true,
    },
  });

  await prisma.clinicClosure.upsert({
    where: { id: 'weekly-closure-sunday' },
    update: { isActive: true },
    create: {
      id: 'weekly-closure-sunday',
      closureType: 'WEEKLY_RULE',
      dayOfWeek: 0,
      reason: 'Fermeture hebdomadaire (Dimanche)',
      isActive: true,
    },
  });

  // Ensure payment lookup codes exist
  const codes = [
    { code: 'V1', amountDa: 1000, label: 'Versement 1 000 DA' },
    { code: 'V2', amountDa: 2000, label: 'Versement 2 000 DA' },
    { code: 'V5', amountDa: 5000, label: 'Versement 5 000 DA' },
    { code: 'V10', amountDa: 10000, label: 'Versement 10 000 DA' },
    { code: 'V40', amountDa: 40000, label: 'Versement 40 000 DA' },
  ];
  for (const c of codes) {
    await prisma.paymentCode.upsert({
      where: { code: c.code },
      update: { amountDa: c.amountDa, label: c.label, isActive: true },
      create: c,
    });
  }

  const sampleHoliday = await prisma.clinicBroadcast.findFirst({
    where: { type: 'CONGES_ANNUELS' },
  });

  if (!sampleHoliday) {
    await prisma.clinicBroadcast.create({
      data: {
        id: crypto.randomUUID(),
        type: 'CONGES_ANNUELS',
        title: 'Congé annuel du cabinet',
        content: 'Le cabinet sera fermé pour le congé annuel du 1er au 28 Août.',
        holidayStartDate: new Date('2026-08-01T00:00:00.000Z'),
        holidayEndDate: new Date('2026-08-28T00:00:00.000Z'),
        blocksAgenda: true,
        isPinnedOnMobile: true,
      },
    });
  }

  console.log('✨ Base seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
