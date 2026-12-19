import { z } from 'zod';
/**
 * ตัวแปรฝั่งเซิร์ฟเวอร์ทั้งหมด — อ่านครั้งเดียวและตรวจรูปแบบด้วย Zod
 * ไม่มีค่าใดถูกส่งไปฝั่งเบราว์เซอร์ (ไฟล์นี้ใช้เฉพาะโค้ดฝั่งเซิร์ฟเวอร์)
 */
declare const schema: z.ZodObject<{
    SITE_URL: z.ZodDefault<z.ZodURL>;
    API_URL: z.ZodDefault<z.ZodURL>;
    SUPABASE_URL: z.ZodOptional<z.ZodURL>;
    SUPABASE_SERVICE_ROLE_KEY: z.ZodOptional<z.ZodString>;
    TURNSTILE_SECRET_KEY: z.ZodOptional<z.ZodString>;
    OMISE_SECRET_KEY: z.ZodOptional<z.ZodString>;
    OMISE_WEBHOOK_SECRET: z.ZodOptional<z.ZodString>;
    REDIS_URL: z.ZodOptional<z.ZodString>;
    RESEND_API_KEY: z.ZodOptional<z.ZodString>;
    EMAIL_FROM: z.ZodDefault<z.ZodString>;
    SMTP_HOST: z.ZodOptional<z.ZodString>;
    SMTP_PORT: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    SMTP_USER: z.ZodOptional<z.ZodString>;
    SMTP_PASS: z.ZodOptional<z.ZodString>;
    INVENTORY_ENCRYPTION_KEY: z.ZodOptional<z.ZodString>;
    CRON_SECRET: z.ZodOptional<z.ZodString>;
    SLIP_PROVIDER: z.ZodDefault<z.ZodEnum<{
        none: "none";
        rdcw: "rdcw";
        slipok: "slipok";
    }>>;
    SLIPOK_BRANCH_ID: z.ZodOptional<z.ZodString>;
    SLIPOK_API_KEY: z.ZodOptional<z.ZodString>;
    RDCW_CLIENT_ID: z.ZodOptional<z.ZodString>;
    RDCW_CLIENT_SECRET: z.ZodOptional<z.ZodString>;
    TELEGRAM_BOT_TOKEN: z.ZodOptional<z.ZodString>;
    TELEGRAM_ALERT_CHAT_ID: z.ZodOptional<z.ZodString>;
    VERCEL_GIT_COMMIT_SHA: z.ZodOptional<z.ZodString>;
    VERCEL_GIT_COMMIT_MESSAGE: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ServerEnv = z.infer<typeof schema>;
export declare function env(): ServerEnv;
export declare function requireEnv<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]>;
export {};
