import { Server } from 'socket.io';

let io = null;

/**
 * Initializes Socket.io server attached to the HTTP server.
 * Rooms:
 *   - "clinic_staff": Joined by PC 1, PC 2, and Dentist
 *   - "patient_<patientId>": Private room per logged-in patient
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Staff joins the clinic_staff room
    socket.on('join:staff', () => {
      socket.join('clinic_staff');
      console.log(`👤 Staff joined clinic_staff room: ${socket.id}`);
    });

    // Patient joins their private room
    socket.on('join:patient', (patientId) => {
      if (patientId) {
        socket.join(`patient_${patientId}`);
        console.log(`📱 Patient ${patientId} joined room: ${socket.id}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

/**
 * Returns the current Socket.io server instance.
 * Gracefully returns a no-op emitter if running in a serverless environment (e.g. Vercel)
 * so queue and appointment operations never crash.
 */
export function getIO() {
  if (!io) {
    return {
      to: () => ({
        emit: () => {},
      }),
      emit: () => {},
    };
  }
  return io;
}
