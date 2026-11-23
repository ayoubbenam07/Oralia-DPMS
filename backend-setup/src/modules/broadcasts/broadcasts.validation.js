import { z } from 'zod';

export const createBroadcastSchema = z.object({
  type: z.enum(['HOLIDAY_ANNOUNCEMENT', 'SCHEDULE_CHANGE', 'HEALTH_TIP', 'FAQ']),
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  holidayStartDate: z.string().optional().nullable(),
  holidayEndDate: z.string().optional().nullable(),
  isPinnedOnMobile: z.boolean().default(true),
});

