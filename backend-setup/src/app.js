import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { isOriginAllowed } from './config/socket.js';
import { authenticate } from './middlewares/auth.middleware.js';
import { allStaff } from './middlewares/rbac.middleware.js';
import { uuidParam } from './middlewares/validate.middleware.js';

// Module routers
import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import * as adminController from './modules/admin/admin.controller.js';
import patientsRoutes from './modules/patients/patients.routes.js';
import treatmentsRoutes from './modules/treatments/treatments.routes.js';
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
import closuresRoutes from './modules/closures/closures.routes.js';
import queueRoutes from './modules/queue/queue.routes.js';
import sessionsRoutes from './modules/sessions/sessions.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import prescriptionsRoutes from './modules/prescriptions/prescriptions.routes.js';
import broadcastsRoutes from './modules/broadcasts/broadcasts.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import cashflowRoutes from './modules/cashflow/cashflow.routes.js';
import plansRoutes from './modules/plans/plans.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import { processReminders } from './jobs/reminders.job.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.statusCode = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/', (req, res) => {
  res.json({
    name: 'Oralia Dental Clinic API',
    status: 'online',
    version: '1.0.0',
    documentation: '/api/v1',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'Oralia Backend is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

const API_PREFIX = '/api/v1';

app.get(`${API_PREFIX}/cron/reminders`, async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized cron trigger' });
  }
  const result = await processReminders();
  return res.json(result);
});

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.get(`${API_PREFIX}/system/status`, authenticate, allStaff, adminController.getSystemStatus);
app.get(`${API_PREFIX}/notifications`, authenticate, allStaff, adminController.getNotifications);
app.patch(`${API_PREFIX}/notifications/:id/read`, authenticate, allStaff, uuidParam('id'), adminController.markNotificationRead);

app.use(`${API_PREFIX}/patients`, patientsRoutes);
app.use(`${API_PREFIX}/treatments`, treatmentsRoutes);
app.use(`${API_PREFIX}/appointments`, appointmentsRoutes);
app.use(`${API_PREFIX}/closures`, closuresRoutes);
app.use(`${API_PREFIX}/queue`, queueRoutes);
app.use(`${API_PREFIX}/sessions`, sessionsRoutes);
app.use(`${API_PREFIX}/payments`, paymentsRoutes);
app.use(`${API_PREFIX}/prescriptions`, prescriptionsRoutes);
app.use(`${API_PREFIX}/broadcasts`, broadcastsRoutes);
app.use(`${API_PREFIX}/analytics`, analyticsRoutes);
app.use(`${API_PREFIX}/cashflow`, cashflowRoutes);
app.use(`${API_PREFIX}/plans`, plansRoutes);
app.use(`${API_PREFIX}/reports`, reportsRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global Error Handler (never leaks stack traces or raw DB error details)
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err.message);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : err.message,
  });
});

export default app;
