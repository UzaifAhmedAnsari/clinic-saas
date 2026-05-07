import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../../.env');

dotenv.config();
if (existsSync(rootEnvPath)) dotenv.config({ path: rootEnvPath, override: false });

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  DATABASE_URL: z.string().url().or(z.string().startsWith('postgresql://')),
  API_PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000,http://localhost:3001'),
  JWT_ACCESS_SECRET: z.string().min(12).default('dev-access-secret-change-me'),
  JWT_REFRESH_SECRET: z.string().min(12).default('dev-refresh-secret-change-me'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  AI_PROVIDER: z.enum(['mock', 'openai', 'gemini']).default('mock'),
  UPLOAD_DIR: z.string().default('uploads'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  SOCIAL_GOOGLE_CLIENT_ID: z.string().optional(),
  SOCIAL_GOOGLE_CLIENT_SECRET: z.string().optional(),
  SOCIAL_GITHUB_CLIENT_ID: z.string().optional(),
  SOCIAL_GITHUB_CLIENT_SECRET: z.string().optional(),
  SOCIAL_APPLE_CLIENT_ID: z.string().optional(),
  SOCIAL_APPLE_CLIENT_SECRET: z.string().optional(),
  SOCIAL_MICROSOFT_CLIENT_ID: z.string().optional(),
  SOCIAL_MICROSOFT_CLIENT_SECRET: z.string().optional()
});

export const env = envSchema.parse(process.env);
