import { z } from 'zod';

export const analyticsQuerySchema = z.object({
  date: z.string().optional(),
});

