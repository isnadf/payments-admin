import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    AUTH_SECRET:
      process.env.NODE_ENV === "production"
        ? z.string()
        : z.string().optional(),
    
    // Admin Dashboard Authentication (Simple Username/Password)
    ADMIN_USERNAME: z.string().min(3),
    ADMIN_PASSWORD: z.string().min(8),
    
    DATABASE_URL: z.string().url(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    
    // Payment Gateway Configuration (for Palestinian Student Fund project)
    MERCHANT_ID: z.string().optional(),
    STORE_KEY: z.string().optional(),
    OK_URL: z.string().url().optional(),
    FAIL_URL: z.string().url().optional(),
    
    // Admin Dashboard Integration (this project)
    ADMIN_DASHBOARD_WEBHOOK_URL: z.string().url().optional(),
    WEBHOOK_SECRET: z.string().optional(),
    WEBHOOK_TIMEOUT: z.string().optional(),
    WEBHOOK_RETRIES: z.string().optional(),
    WEBHOOK_RETRY_DELAY: z.string().optional(),
    
    // Production Security & Monitoring
    SENTRY_DSN: z.string().optional(),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    
    // Email Notifications (optional)
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.string().optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    NOTIFICATION_EMAIL: z.string().email().optional(),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // Palestinian Student Fund API URL (exposed to client)
    NEXT_PUBLIC_PALESTINIAN_FUND_URL: z.string().url().optional(),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    AUTH_SECRET: process.env.AUTH_SECRET,
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    
    // Payment Gateway Configuration (for Palestinian Student Fund project)
    MERCHANT_ID: process.env.MERCHANT_ID,
    STORE_KEY: process.env.STORE_KEY,
    OK_URL: process.env.OK_URL,
    FAIL_URL: process.env.FAIL_URL,
    
    // Admin Dashboard Integration (this project)
    ADMIN_DASHBOARD_WEBHOOK_URL: process.env.ADMIN_DASHBOARD_WEBHOOK_URL,
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,
    WEBHOOK_TIMEOUT: process.env.WEBHOOK_TIMEOUT,
    WEBHOOK_RETRIES: process.env.WEBHOOK_RETRIES,
    WEBHOOK_RETRY_DELAY: process.env.WEBHOOK_RETRY_DELAY,
    
    // Production Security & Monitoring
    SENTRY_DSN: process.env.SENTRY_DSN,
    LOG_LEVEL: process.env.LOG_LEVEL,
    
    // Email Notifications (optional)
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    NOTIFICATION_EMAIL: process.env.NOTIFICATION_EMAIL,
    
    // Client-side environment variables
    NEXT_PUBLIC_PALESTINIAN_FUND_URL: process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
