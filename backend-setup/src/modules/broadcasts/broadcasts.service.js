import prisma from '../../config/db.js';

export async function getBroadcasts(query = {}) {
  const { type, isPinnedOnly } = query;

  const where = {};
  if (type) where.type = type;
  if (isPinnedOnly === 'true' || isPinnedOnly === true) {
    where.isPinnedOnMobile = true;
  }

  const broadcasts = await prisma.clinicBroadcast.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return broadcasts;
}

export async function createBroadcast(data) {
  const {
    type,
    title,
    content,
    holidayStartDate,
    holidayEndDate,
    isPinnedOnMobile = true,
  } = data;

  const broadcast = await prisma.clinicBroadcast.create({
    data: {
      type,
      title,
      content,
      holidayStartDate: holidayStartDate ? new Date(holidayStartDate) : null,
      holidayEndDate: holidayEndDate ? new Date(holidayEndDate) : null,
      isPinnedOnMobile,
    },
  });

  return broadcast;
}

