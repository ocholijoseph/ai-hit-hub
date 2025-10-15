import dotenv from 'dotenv';

dotenv.config();

export const databaseConfig = {
  url: process.env.DATABASE_URL || 'postgresql://localhost:5432/ai_hithub_dev',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
};

export const redisConfig = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
};