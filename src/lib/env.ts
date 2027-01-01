/**
 * ค่า NEXT_PUBLIC_* ของหน้าเว็บ ตรวจรูปแบบเองสั้น ๆ (ไม่ใช้ zod)
 * ไฟล์นี้ถูกโหลดทุกหน้าในเบราว์เซอร์ ถ้าใช้ zod ลูกค้าต้องโหลดเพิ่มราว 27 KB ตั้งแต่หน้าแรก
 * ค่าผิดรูปแบบ = หยุดพร้อมบอกชื่อตัวแปร
 */
function check(name: string, value: string | undefined, ok: (value: string) => boolean): string | undefined {
    if (!value) return undefined;
    if (!ok(value)) throw new Error(`[env] ค่า ${name} ไม่ถูกต้อง`);
    return value;
}
const isUrl = (value: string) => {
    try {
        return Boolean(new URL(value));
    } catch {
        return false;
    }
};
const any = () => true;

// ต้องอ้างทีละตัวแปรเพื่อให้ Next ฝังค่า NEXT_PUBLIC_* ตอน build
export const publicEnv = {
    NEXT_PUBLIC_SITE_URL:
        check("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL, isUrl) ?? "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: check("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL, isUrl),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: check(
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        any,
    ),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: check(
        "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
        any,
    ),
    NEXT_PUBLIC_OMISE_PUBLIC_KEY: check(
        "NEXT_PUBLIC_OMISE_PUBLIC_KEY",
        process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY,
        (value) => value.startsWith("pkey_"),
    ),
};

/** ไม่มีค่า Supabase = demo mode: แสดงข้อมูลตัวอย่าง ปิดการสั่งซื้อจริง */
export const isSupabaseConfigured = Boolean(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL && publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/** Supabase จำลองบนเครื่อง (varinzxify-api/local-supabase): ไม่มี Google และ 2FA */
export const isLocalSupabase = Boolean(publicEnv.NEXT_PUBLIC_SUPABASE_URL?.includes("/local-supabase"));

/** OAuth ใช้ได้เฉพาะ Supabase จริง ไม่รองรับใน local emulator */
export const socialSignInEnabled = isSupabaseConfigured && !isLocalSupabase;
