import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from './env.js';
import prisma from './db.js';

let io = null;

/**
 * Checks whether an incoming origin is allowed by the clinic CORS policy.
 */
export function isOriginAllowed(origin) {
  if (!origin) {
    return env.ALLOW_ELECTRON_NULL_ORIGIN;
  }
  if (origin === 'file://' && env.ALLOW_ELECTRON_NULL_ORIGIN) {
    return true;
  }
  return env.CORS_ORIGINS.includes(origin);
}

/**
 * Initializes authenticated Socket.io server attached to the HTTP server.
 * Rooms are assigned strictly from the verified JWT:
 *   - "clinic_staff" and "role_<ROLE>" for authenticated active staff
 *   - "patient_<patientId>" for authenticated patients (own room only)
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const rawAuth = socket.handshake.auth?.token || socket.handshake.headers?.authorization || '';
      const token = rawAuth.startsWith('Bearer ') ? rawAuth.slice(7) : rawAuth;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.JWT_SECRET);
      if (!decoded || !['staff', 'patient'].includes(decoded.tokenType)) {
        return next(new Error('Invalid token type'));
      }

      if (decoded.tokenType === 'staff') {
        const staff = await prisma.staffUser.findUnique({
          where: { id: decoded.id },
          select: { id: true, role: true, isActive: true },
        });
        if (!staff || !staff.isActive) {
          return next(new Error('Staff account inactive'));
        }
        if (decoded.sid) {
          const session = await prisma.staffSession.findUnique({
            where: { id: decoded.sid },
            select: { revokedAt: true, expiresAt: true },
          });
          if (!session || session.revokedAt || session.expiresAt < new Date()) {
            return next(new Error('Session expired or revoked'));
          }
        }
        socket.user = { ...decoded, role: staff.role };
      } else {
        socket.user = decoded;
      }

      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;

    if (user.tokenType === 'staff') {
      socket.join('clinic_staff');
      socket.join(`role_${user.role}`);
    } else if (user.tokenType === 'patient' && user.patientId) {
      socket.join(`patient_${user.patientId}`);
    }

    // Legacy client events validated against authenticated identity (no cross-room spoofing)
    socket.on('join:staff', () => {
      if (user.tokenType === 'staff') {
        socket.join('clinic_staff');
        socket.join(`role_${user.role}`);
      }
    });

    socket.on('join:patient', (patientId) => {
      if (user.tokenType === 'patient' && patientId && patientId === user.patientId) {
        socket.join(`patient_${user.patientId}`);
      }
    });
  });

  return io;
}

/**
 * Returns the current Socket.io server instance.
 * Gracefully returns a no-op emitter if running in a serverless environment (e.g. Vercel).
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
