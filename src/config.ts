import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  X_USERNAME: z.string().min(1, 'X_USERNAME is required'),
  HEADLESS: z.string().transform((val) => val === 'true').default('false'),
  USER_DATA_DIR: z.string().default('./playwright-profile'),
  
  SCROLL_DELAY_MS_MIN: z.string().transform(Number).default('1200'),
  SCROLL_DELAY_MS_MAX: z.string().transform(Number).default('2500'),
  CLICK_DELAY_MS_MIN: z.string().transform(Number).default('800'),
  CLICK_DELAY_MS_MAX: z.string().transform(Number).default('1800'),
  LOOP_DELAY_MS_MIN: z.string().transform(Number).default('300'),
  LOOP_DELAY_MS_MAX: z.string().transform(Number).default('800'),

  MAX_IDLE_ROUNDS: z.string().transform(Number).default('12'),
  DRY_RUN: z.string().transform((val) => val === 'true').default('true'),
  MAX_TOTAL_ACTIONS: z.string().transform(Number).default('0'), // 0 = unlimited
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Configuration Error:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
