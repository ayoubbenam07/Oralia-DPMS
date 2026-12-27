import cron from 'node-cron';
import prisma from '../config/db.js';
import { sendAppointmentReminder } from '../utils/push.util.js';

/**
 * Runs daily at 08:00 AM and 06:00 PM to combat the clinic's ~25% no-show rate.
 * Cron expression: 0 8,18 * * *
 */
export function initReminderJob() {
  console.log('⏰ Initializing 24h/48h appointment reminder cron job (08:00 & 18:00)...');

  // Schedule job: At minute 0 of hour 8 and 18
  cron.schedule('0 8,18 * * *', async () => {
    console.log('🔔 [CRON] Running appointment reminder check...');
    await processReminders();
  });
}

/**
 * Core reminder processing logic — can also be called directly by Vercel Cron or testing.
 */
export async function processReminders() {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const startOfTomorrow = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 0, 0, 0);
    const endOfTomorrow = new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 23, 59, 59, 999);

    // Query appointments for tomorrow where reminder has not been sent yet
    const appointments = await prisma.appointment.findMany({
      where: {
        isArchived: false,
        appointmentDate: {
          gte: startOfTomorrow,
          lte: endOfTomorrow,
        },
        status: 'BOOKED',
        reminder24hSent: false,
        patient: { isArchived: false, noSmartphone: false },
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            surname: true,
            fcmPushToken: true,
          },
        },
      },
    });

    console.log(`📋 [CRON] Found ${appointments.length} appointments needing reminders.`);

    let sentCount = 0;

    for (const apt of appointments) {
      if (apt.patient.fcmPushToken) {
        await sendAppointmentReminder(apt.patient.fcmPushToken, {
          patientName: `${apt.patient.firstName} ${apt.patient.surname}`,
          appointmentDate: apt.appointmentDate,
        });
      }

      // Mark reminder as sent
      await prisma.appointment.update({
        where: { id: apt.id },
        data: { reminder24hSent: true },
      });

      sentCount++;
    }

    console.log(`✅ [CRON] Completed sending ${sentCount} reminders.`);
    return { success: true, sentCount, totalChecked: appointments.length };
  } catch (err) {
    console.error('❌ [CRON] Error during reminder job:', err.message);
    return { success: false, error: err.message };
  }
}
