import cron from 'node-cron';
import prisma from '../utils/prisma';
import { sendAppointmentReminder, sendMedicationReminder } from '../services/emailService';

/**
 * Starts all scheduled background jobs
 * Runs every hour to check for:
 * - Upcoming appointment reminders (24 hours before)
 * - Medication reminders based on time of day
 */
export function startReminderJob() {
  // Check every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    console.log('[Background Job] Checking reminders...');
    await checkAppointmentReminders();
    await checkMedicationReminders();
  });

  console.log('[Background Job] Reminder scheduler started');
}

/**
 * Finds appointments scheduled for tomorrow and sends reminders
 */
async function checkAppointmentReminders() {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        slotDate: { gte: tomorrow, lt: dayAfter },
        status: 'CONFIRMED',
      },
      include: {
        patient: { include: { user: { select: { email: true, name: true } } } },
        doctor: { include: { user: { select: { name: true } } } },
      },
    });

    for (const apt of appointments) {
      const dateStr = apt.slotDate.toISOString().split('T')[0];

      // Send email reminder
      await sendAppointmentReminder(
        apt.patient.user.email,
        apt.patient.user.name,
        apt.doctor.user.name,
        dateStr,
        apt.slotTime
      );

      // Create in-app notification
      await prisma.notification.create({
        data: {
          userId: apt.patient.userId,
          type: 'APPOINTMENT_REMINDER',
          title: 'Appointment Tomorrow',
          message: `Reminder: You have an appointment with Dr. ${apt.doctor.user.name} tomorrow at ${apt.slotTime}.`,
          data: { appointmentId: apt.id },
        },
      });
    }

    if (appointments.length > 0) {
      console.log(`[Background Job] Sent ${appointments.length} appointment reminders`);
    }
  } catch (error) {
    console.error('[Background Job] Appointment reminder error:', error);
  }
}

/**
 * Checks medication schedules and sends reminders at appropriate times
 */
async function checkMedicationReminders() {
  try {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;

    const reminders = await prisma.medicationReminder.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
      include: {
        patient: { include: { user: { select: { email: true, name: true } } } },
      },
    });

    for (const reminder of reminders) {
      const customTimes: string[] = (reminder.customTimes as any) || [];
      const frequencies: string[] = (reminder.frequency as any) || [];

      const timeMap: Record<string, string> = {
        morning: '08:00',
        afternoon: '13:00',
        evening: '18:00',
        night: '21:00',
      };

      const shouldSend = customTimes.includes(currentTime) ||
        frequencies.some((f) => timeMap[f] === currentTime);

      if (shouldSend) {
        await sendMedicationReminder(
          reminder.patient.user.email,
          reminder.patient.user.name,
          reminder.medicineName,
          reminder.dosage,
          currentTime
        );

        await prisma.notification.create({
          data: {
            userId: reminder.patient.userId,
            type: 'MEDICATION_REMINDER',
            title: 'Medication Reminder',
            message: `Time to take ${reminder.medicineName} (${reminder.dosage}).`,
            data: { reminderId: reminder.id },
          },
        });

        console.log(`[Background Job] Sent medication reminder for ${reminder.medicineName} to ${reminder.patient.user.email}`);
      }
    }
  } catch (error) {
    console.error('[Background Job] Medication reminder error:', error);
  }
}
