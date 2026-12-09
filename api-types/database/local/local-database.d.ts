import { PGlite } from '@electric-sql/pglite';
/**
 * ฐานข้อมูลสำหรับพัฒนาบนเครื่อง (ใช้เมื่อยังไม่ได้ตั้งค่า SUPABASE_URL)
 * Postgres จริงที่รันใน Node ผ่าน PGlite — ไม่ต้องมี Docker
 * ครั้งแรกรัน: schema auth จำลอง → migrations → seed → บัญชีแอดมิน (LOCAL_ADMIN_EMAIL / LOCAL_ADMIN_PASSWORD)
 * ข้อมูลเก็บที่ varinzxify-api/.local-data/ (ลบโฟลเดอร์นี้ = เริ่มฐานข้อมูลใหม่)
 */
export declare const LOCAL_DATA_DIR: string;
/** ฐานข้อมูลตัวเดียวทั้งโปรเซส (รอดจาก hot reload ของ next dev) */
export declare function localDb(): Promise<PGlite>;
/** สำหรับเทสต์: ฐานข้อมูลในหน่วยความจำ */
export declare function useMemoryDb(): Promise<PGlite>;
export declare function hashPassword(password: string): string;
