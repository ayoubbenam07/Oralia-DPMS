import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import fs from 'fs';
import path from 'path';
import env from '../config/env.js';

let firebaseInitialized = false;

/**
 * Initializes the Firebase Admin SDK using either:
 * 1. env.FIREBASE_SERVICE_ACCOUNT (JSON string in environment variable for Vercel/Production)
 * 2. env.FIREBASE_SERVICE_ACCOUNT_PATH (Local JSON file path for development)
 */
function initFirebaseAdmin() {
  if (firebaseInitialized) return true;
  if (getApps().length > 0) {
    firebaseInitialized = true;
    return true;
  }

  try {
    let serviceAccount = null;

    // 1. Try reading from FIREBASE_SERVICE_ACCOUNT env var (JSON string)
    if (env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        serviceAccount = typeof env.FIREBASE_SERVICE_ACCOUNT === 'string'
          ? JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)
          : env.FIREBASE_SERVICE_ACCOUNT;
      } catch (err) {
        console.warn('⚠️ Could not parse FIREBASE_SERVICE_ACCOUNT JSON string:', err.message);
      }
    }

    // 2. Try reading from local service account JSON file if not found yet
    if (!serviceAccount && env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const resolvedPath = path.resolve(process.cwd(), env.FIREBASE_SERVICE_ACCOUNT_PATH);
      if (fs.existsSync(resolvedPath)) {
        const raw = fs.readFileSync(resolvedPath, 'utf8');
        serviceAccount = JSON.parse(raw);
      }
    }

    if (serviceAccount && serviceAccount.private_key && serviceAccount.client_email) {
      initializeApp({
        credential: cert(serviceAccount),
      });
      firebaseInitialized = true;
      console.log(`🔥 Firebase Admin SDK initialized for project: ${serviceAccount.project_id}`);
      return true;
    }
  } catch (err) {
    console.error('❌ Failed to initialize Firebase Admin SDK:', err.message);
  }

  return false;
}

/**
 * Sends a push notification to a patient device via Firebase Cloud Messaging (FCM HTTP v1 API).
 * 
 * @param {string} fcmToken - Patient's device FCM push token
 * @param {{ title: string, body: string, data?: object }} payload
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 */
export async function sendPushNotification(fcmToken, { title, body, data = {} }) {
  if (!fcmToken) {
    return { success: false, error: 'No FCM token provided' };
  }

  const isReady = initFirebaseAdmin();
  if (!isReady) {
    // Development fallback mode: log instead of sending
    console.log(`📱 [FCM-DEV] Push notification (not sent - Firebase credentials not loaded):`);
    console.log(`   To: ${fcmToken.substring(0, 20)}...`);
    console.log(`   Title: ${title}`);
    console.log(`   Body: ${body}`);
    return { success: true, messageId: 'dev-mode' };
  }

  try {
    // Ensure all data values are strings as required by FCM
    const stringifiedData = {};
    for (const [key, value] of Object.entries(data)) {
      stringifiedData[key] = String(value);
    }

    const message = {
      token: fcmToken,
      notification: {
        title,
        body,
      },
      data: stringifiedData,
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
    };

    const messaging = getMessaging();
    const response = await messaging.send(message);
    console.log(`✅ Push notification sent successfully: ${response}`);
    return { success: true, messageId: response };
  } catch (err) {
    console.error('❌ Error sending Firebase push notification:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Sends a queue callback notification (C9).
 * High-priority push to tell a stepped-out patient to return to the clinic.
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
 * Sends a digital prescription notification.
 */
export async function sendPrescriptionNotification(fcmToken, patientName) {
  return sendPushNotification(fcmToken, {
    title: '💊 Nouvelle ordonnance disponible',
    body: `${patientName}, une ordonnance a été ajoutée à votre compte Oralia.`,
    data: { type: 'NEW_PRESCRIPTION' },
  });
}
