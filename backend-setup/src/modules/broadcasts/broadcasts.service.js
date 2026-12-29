import prisma from '../../config/db.js';
import { writeAuditLog } from '../../config/dbContext.js';

export async function getBroadcasts(query = {}) {
  const { type, isPinnedOnly } = query;

  const where = {};
  if (type) where.type = type;
  if (isPinnedOnly === 'true' || isPinnedOnly === true) {
    where.isPinnedOnMobile = true;
  }

  return prisma.clinicBroadcast.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: { select: { id: true, fullName: true, role: true } },
    },
  });
}

export async function createBroadcast(data, actor, ipAddress) {
  const {
    type,
    title,
    content,
    holidayStartDate,
    holidayEndDate,
    blocksAgenda,
    isPinnedOnMobile = true,
  } = data;

  const shouldBlock =
    blocksAgenda !== undefined
      ? blocksAgenda
      : type === 'CONGES_ANNUELS' || type === 'FERMETURE_EXCEPTIONNELLE';

  return prisma.$transaction(async (tx) => {
    const broadcast = await tx.clinicBroadcast.create({
      data: {
        type,
        title,
        content,
        holidayStartDate: holidayStartDate ? new Date(`${holidayStartDate}T00:00:00.000Z`) : null,
        holidayEndDate: holidayEndDate ? new Date(`${holidayEndDate}T00:00:00.000Z`) : null,
        blocksAgenda: shouldBlock,
        isPinnedOnMobile,
        createdById: actor.id,
      },
    });
    await writeAuditLog(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: 'CLINIC_BROADCAST_CREATED',
      objectType: 'ClinicBroadcast',
      objectId: broadcast.id,
      afterJson: { type, title, blocksAgenda: shouldBlock },
      ipAddress,
    });
    return broadcast;
  });
}
