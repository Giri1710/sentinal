import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number()
    .int()
    .positive()
    .default(5000),

    FRONTEND_ORIGINS: z.string()
  .default('http://localhost:5173'),

  MONGODB_URI: z.string()
    .optional()
    .default(''),

  GEMINI_API_KEY: z.string()
    .optional()
    .default(''),

  GEMINI_MODEL: z.string()
    .default('gemini-3.8-flash'),

  CPU_ALERT_THRESHOLD: z.coerce.number()
    .min(1)
    .max(100)
    .default(80),

  JWT_SECRET: z.string()
    .optional()
    .default(''),

  JWT_EXPIRES_IN: z.string()
    .default('8h'),

  OTP_PEPPER: z.string()
    .optional()
    .default(''),

  APPROVER_EMAIL: z.string()
    .email()
    .optional()
    .or(z.literal('')),

  EMAIL_USER: z.string()
    .optional()
    .default(''),

  EMAIL_PASS: z.string()
    .optional()
    .default('')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = parsed.data;