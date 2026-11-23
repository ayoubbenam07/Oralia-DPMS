import prisma from '../src/config/db.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Starting Oralia database seeding...');

  const passwordHash = await bcrypt.hash('Oralia2026!', 10);

  const staffMembers = [
    {
      fullName: 'Dr. Amine Benali',
      username: 'dentist',
      passwordHash,
      role: 'DENTIST',
      pcStation: 'CABINET_DENTIST',
      isActive: true,
    },
    {
      fullName: 'Sarah Informaticienne',
      username: 'informaticienne',
      passwordHash,
      role: 'INFORMATICIENNE',
      pcStation: 'PC_1_INFORMATICIENNE',
      isActive: true,
    },
    {
      fullName: 'Yasmine Reception',
      username: 'receptionist',
      passwordHash,
      role: 'RECEPTIONIST',
      pcStation: 'PC_2_RECEPTIONIST',
      isActive: true,
    },
    {
      fullName: 'Fatima Assistant',
      username: 'assistant',
      passwordHash,
      role: 'ASSISTANT',
      pcStation: 'CHAIRSIDE_ASSISTANT',
      isActive: true,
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
      },
      create: staff,
    });
    console.log(`✅ Seeded staff user: ${user.fullName} (${user.role}) - login: ${user.username}`);
  }

  // Seed sample clinic broadcast / holiday notice
  const sampleHoliday = await prisma.clinicBroadcast.findFirst({
    where: { type: 'HOLIDAY_ANNOUNCEMENT' },
  });

  if (!sampleHoliday) {
    await prisma.clinicBroadcast.create({
      data: {
        type: 'HOLIDAY_ANNOUNCEMENT',
        title: 'Congé annuel du cabinet',
        content: 'Le cabinet sera fermé pour le congé annuel du 1er au 28 Août.',
        holidayStartDate: new Date('2026-08-01'),
        holidayEndDate: new Date('2026-08-28'),
        isPinnedOnMobile: true,
      },
    });
    console.log('✅ Seeded sample annual holiday broadcast.');
  }

  console.log('✨ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

