/**
 * ยังไม่ได้ตั้งค่า Supabase = ใช้ Supabase จำลองบนเครื่อง (src/database/local) — เฉพาะตอนพัฒนา
 * production ต้องตั้ง SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (หรือ LOCAL_SUPABASE=true ถ้าตั้งใจใช้ตัวจำลอง)
 */
export declare function isLocalSupabase(): boolean;
/**
 * Client สิทธิ์ service role — ข้าม RLS ได้ ใช้เฉพาะโค้ดฝั่งเซิร์ฟเวอร์
 * (route handler, server action, webhook) ห้าม import จาก Client Component
 */
export declare function createAdminClient(): import("@supabase/supabase-js").SupabaseClient<any, "public", "public", any, any>;
