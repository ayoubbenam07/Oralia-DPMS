import express from 'express';
import cors from 'cors';

// Module routers
import authRoutes from './modules/auth/auth.routes.js';
import patientsRoutes from './modules/patients/patients.routes.js';
import treatmentsRoutes from './modules/treatments/treatments.routes.js';
import appointmentsRoutes from './modules/appointments/appointments.routes.js';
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

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root & Health Checks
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

// REST API Base URL: /api/v1
const API_PREFIX = '/api/v1';

// Automated Cron Endpoint for Vercel Cron Jobs (08:00 & 18:00)
app.get(`${API_PREFIX}/cron/reminders`, async (req, res) => {
  const authHeader = req.headers.authorization;
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized cron trigger' });
  }
  const result = await processReminders();
  res.json(result);
});

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/patients`, patientsRoutes);
app.use(`${API_PREFIX}/treatments`, treatmentsRoutes);
app.use(`${API_PREFIX}/appointments`, appointmentsRoutes);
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

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

export default app;
