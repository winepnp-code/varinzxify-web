import { z } from "zod";

const publicSchema = z.object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_OMISE_PUBLIC_KEY: z.string().startsWith("pkey_").optional(),
});

// ต้องอ้างทีละตัวแปรเพื่อให้ Next ฝังค่า NEXT_PUBLIC_* ตอน build
export const publicEnv = publicSchema.parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || undefined,
    NEXT_PUBLIC_OMISE_PUBLIC_KEY: process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY || undefined,
});

/** ไม่มีค่า Supabase = demo mode: แสดงข้อมูลตัวอย่าง ปิดการสั่งซื้อจริง */
export const isSupabaseConfigured = Boolean(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL && publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/** Supabase จำลองบนเครื่อง (varinzxify-api/local-supabase): ไม่มี Google และ 2FA */
export const isLocalSupabase = Boolean(publicEnv.NEXT_PUBLIC_SUPABASE_URL?.includes("/local-supabase"));

/** OAuth ใช้ได้เฉพาะ Supabase จริง ไม่รองรับใน local emulator */
export const socialSignInEnabled = isSupabaseConfigured && !isLocalSupabase;
