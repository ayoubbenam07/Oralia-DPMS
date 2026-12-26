import { z } from 'zod';

const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const day = z.string().refine(isValidCalendarDate, { message: 'Invalid calendar date (expected YYYY-MM-DD)' });
export const reportKeys = ['overview', 'activity', 'acquisition', 'absences', 'revenue', 'receivables', 'estimates', 'retention', 'demographics', 'waiting', 'satisfaction', 'lab-stock'];
export const reportQuery = z.object({ from: day.optional(), to: day.optional() }).refine((value) => !value.from || !value.to || value.from <= value.to, { message: 'from must be before or equal to to' });
export const reportKeySchema = z.enum(reportKeys);
export const builderSchema = z.object({
  from: day,
  to: day,
  dimension: z.enum(['month', 'category', 'status']),
  measure: z.enum(['collections', 'appointments', 'newPatients', 'acceptanceRate']),
  chartType: z.enum(['bar', 'line', 'table']),
}).refine((value) => value.from <= value.to, { message: 'from must be before or equal to to' });
