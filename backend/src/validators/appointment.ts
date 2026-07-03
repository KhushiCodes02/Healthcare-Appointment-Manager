import { z } from 'zod';

export const bookAppointmentSchema = z.object({
  doctorId: z.string(),
  slotDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date format. Use YYYY-MM-DD.',
  }),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  reason: z.string().optional(),
});

export const rescheduleSchema = z.object({
  slotDate: z.string().refine((val) => !isNaN(Date.parse(val))),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const symptomSchema = z.object({
  appointmentId: z.string(),
  description: z.string().min(10, 'Please describe your symptoms in detail (at least 10 characters)'),
  severity: z.enum(['mild', 'moderate', 'severe']).optional(),
  duration: z.string().optional(),
});
