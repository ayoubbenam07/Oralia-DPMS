import env from '../config/env.js';

/**
 * Firebase Cloud Messaging (FCM) Push Notifications utility.
 * 
 * Sends push notifications to patient devices via their FCM tokens
 * for live queue callbacks and appointment reminders.
 * 
 * NOTE: Requires FCM_SERVER_KEY in environment. If not configured,
 * notifications are logged but not sent (development mode).
 */

/**
 * Sends a push notification to a single device.
 * @param {string} fcmToken - The patient's FCM device token
 * @param {{ title: string, body: string, data?: object }} payload
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 */
export async function sendPushNotification(fcmToken, { title, body, data = {} }) {
  if (!fcmToken) {
    return { success: false, error: 'No FCM token provided' };
  }

  if (!env.FCM_SERVER_KEY) {
    // Development mode: log instead of sending
    console.log(`📱 [FCM-DEV] Push notification (not sent - no FCM_SERVER_KEY):`);
    console.log(`   To: ${fcmToken.substring(0, 20)}...`);
    console.log(`   Title: ${title}`);
    console.log(`   Body: ${body}`);
    return { success: true, messageId: 'dev-mode' };
  }

  try {
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${env.FCM_SERVER_KEY}`,
      },
      body: JSON.stringify({
        to: fcmToken,
        notification: { title, body },
        data,
      }),
    });

    const result = await response.json();

    if (result.success === 1) {
      return { success: true, messageId: result.results?.[0]?.message_id };
    } else {
      console.error('❌ FCM send failed:', result);
      return { success: false, error: result.results?.[0]?.error || 'FCM send failed' };
    }
  } catch (err) {
    console.error('❌ FCM request error:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a queue callback notification (C9).
 * High-priority push to tell a stepped-out patient to come back.
 */
export async function sendCallbackNotification(fcmToken, patientName) {
  return sendPushNotification(fcmToken, {
    title: '📞 Revenez au cabinet !',
    body: `${patientName}, c'est bientôt votre tour. Merci de revenir dans la salle d'attente.`,
    data: { type: 'QUEUE_CALLBACK' },
  });
}

/**
 * Sends an appointment reminder notification.
 * Used by the cron job to reduce the 25% no-show rate.
 */
export async function sendAppointmentReminder(fcmToken, { patientName, appointmentDate }) {
  const dateStr = new Date(appointmentDate).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return sendPushNotification(fcmToken, {
    title: '🦷 Rappel de rendez-vous',
    body: `${patientName}, vous avez un rendez-vous ${dateStr}. Confirmez votre présence dans l'application Oralia.`,
    data: { type: 'APPOINTMENT_REMINDER' },
  });
}

/**
 * Sends a prescription notification.
 */
export async function sendPrescriptionNotification(fcmToken, patientName) {
  return sendPushNotification(fcmToken, {
    title: '💊 Nouvelle ordonnance disponible',
    body: `${patientName}, une ordonnance a été ajoutée à votre compte Oralia.`,
    data: { type: 'NEW_PRESCRIPTION' },
  });
}

