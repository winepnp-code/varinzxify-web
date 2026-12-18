/**
 * ตรวจตัวแปรที่หน้าร้านขาดไม่ได้ตอนเปิดเซิร์ฟเวอร์จริง (ข้อ 11 การตรวจความปลอดภัย)
 * ขาดตัวไหน = หยุดพร้อมบอกชื่อ (ไม่รันต่อด้วยค่าว่าง เช่น ยิง API ไป localhost หรือเปิดโหมดตัวอย่างบนเว็บจริงโดยไม่ตั้งใจ)
 * ตัวแปรของฟีเจอร์เสริม (Turnstile, Omise) ไม่ต้องมี: ไม่ตั้ง = ปิดเฉพาะฟีเจอร์นั้น (lib/env.ts)
 */
const REQUIRED: string[][] = [
    ["API_URL", "NEXT_PUBLIC_API_URL"],
    // เซิร์ฟเวอร์หน้าร้านส่ง IP ลูกค้าจริงให้ API (lib/api/client.ts) ไม่มี = ลูกค้าทุกคนถูกนับเป็น IP เดียว
    ["INTERNAL_API_KEY"],
    ["NEXT_PUBLIC_SITE_URL"],
];
// ค่า Supabase: ไม่มี = โหมดตัวอย่าง (lib/env.ts isSupabaseConfigured) จึงต้องมีเสมอ
// ยกเว้นตั้งใจเปิดโหมดตัวอย่างด้วย VARINZXIFY_DEMO_MODE=true (ใช้กับ e2e โหมดตัวอย่าง playwright.config.ts เท่านั้น ห้ามตั้งบนเว็บจริง)
const SUPABASE_REQUIRED: string[][] = [["NEXT_PUBLIC_SUPABASE_URL"], ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]];

export async function register() {
    if (process.env.NEXT_RUNTIME !== "nodejs") return;
    if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
    const demo = process.env.VARINZXIFY_DEMO_MODE === "true";
    const required = demo ? REQUIRED : [...REQUIRED, ...SUPABASE_REQUIRED];
    const missing = required.filter((names) => !names.some((n) => process.env[n]?.trim())).map((n) => n.join(" หรือ "));
    if (missing.length) {
        throw new Error(
            `[env] หยุดเปิดเซิร์ฟเวอร์: ยังไม่ได้ตั้งค่า ${missing.join(", ")} (ดู varinzxify-client/.env.example)`,
        );
    }
}
