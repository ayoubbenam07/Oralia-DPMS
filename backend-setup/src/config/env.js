import dotenv from 'dotenv';
dotenv.config();

const env = {
  PORT: process.env.PORT || 5001,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || 'oralia-dev-secret-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  FCM_SERVER_KEY: process.env.FCM_SERVER_KEY || '',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

export default env;

