/**
 * "Supabase จำลอง" สำหรับพัฒนาบนเครื่อง — ใช้เมื่อยังไม่ได้ตั้งค่า SUPABASE_URL
 * supabase-js คุยกับที่นี่ได้เหมือน Supabase จริง: /rest/v1 (ฐานข้อมูล), /auth/v1 (ผู้ใช้), /storage/v1 (ไฟล์)
 * - API เรียกแบบ in-process (trusted = service role) ผ่าน localFetch
 * - เบราว์เซอร์/หน้าเว็บเรียกผ่าน HTTP ที่ /local-supabase/* ได้เฉพาะ auth และ storage ที่มี token เท่านั้น
 */
export declare const LOCAL_SUPABASE_PATH = "/local-supabase";
export declare const LOCAL_SERVICE_KEY = "local-service-role";
export declare function localSupabaseUrl(): string;
export declare function handleLocalSupabase(request: Request, trusted: boolean): Promise<Response>;
/** fetch สำหรับ supabase-js ฝั่ง API: ส่งเข้า gateway ในโปรเซสเดียวกัน ไม่ผ่านเครือข่าย */
export declare const localFetch: typeof fetch;
