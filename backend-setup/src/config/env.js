import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

function resolveJwtSecret() {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (isProduction) {
    throw new Error('FATAL: JWT_SECRET must be set and at least 32 characters in production');
  }
  if (configured && configured.length > 0) {
    console.warn('⚠️  [SECURITY] JWT_SECRET is shorter than 32 characters; configure a stronger secret.');
    return configured;
  }
  // Ephemeral random secret in non-production when unset (never a predictable hardcoded string)
  if (!process.env.__EPHEMERAL_DEV_JWT_SECRET) {
    process.env.__EPHEMERAL_DEV_JWT_SECRET = crypto.randomBytes(32).toString('hex');
  }
  console.warn('⚠️  [SECURITY] JWT_SECRET not set; using ephemeral development secret.');
  return process.env.__EPHEMERAL_DEV_JWT_SECRET;
}

function resolveRefreshSecret(jwtSecret) {
  const configured = process.env.JWT_REFRESH_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  return crypto.createHmac('sha256', jwtSecret).update('oralia-refresh-key-v1').digest('hex');
}

function parseCorsOrigins() {
  const raw = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '';
  const list = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (list.length > 0) return list;
  if (isProduction) {
    return ['app://oralia'];
  }
  return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'app://oralia'];
}

const JWT_SECRET = resolveJwtSecret();

const env = {
  PORT: process.env.PORT || 5001,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET,
  JWT_REFRESH_SECRET: resolveRefreshSecret(JWT_SECRET),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CORS_ORIGINS: parseCorsOrigins(),
  ALLOW_ELECTRON_NULL_ORIGIN: process.env.ALLOW_ELECTRON_NULL_ORIGIN !== 'false',
  FCM_SERVER_KEY: process.env.FCM_SERVER_KEY || '',
  FIREBASE_SERVICE_ACCOUNT: process.env.FIREBASE_SERVICE_ACCOUNT || '',
  FIREBASE_SERVICE_ACCOUNT_PATH: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json',
  NODE_ENV,
  isProduction,
};

export default env;
