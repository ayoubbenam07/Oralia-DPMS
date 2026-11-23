import http from 'http';
import app from './app.js';
import env from './config/env.js';
import prisma from './config/db.js';
import { initSocket } from './config/socket.js';
import { initReminderJob } from './jobs/reminders.job.js';

const server = http.createServer(app);

// 1. Initialize Socket.io server
initSocket(server);

// 2. Connect to Database & Start Server
async function startServer() {
  try {
    await prisma.$connect();
    console.log('💎 Connected to Neon DB successfully!');

    // 3. Initialize Background Cron Job
    initReminderJob();

    server.listen(env.PORT, () => {
      console.log(`🚀 Oralia Backend running at http://localhost:${env.PORT}`);
      console.log(`📡 Base API URL: http://localhost:${env.PORT}/api/v1`);
      console.log(`🔌 Socket.io ready for real-time waiting room & queue events`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful Shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('Database disconnected. Process terminated.');
  });
});

startServer();

