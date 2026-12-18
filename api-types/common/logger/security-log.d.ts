/**
 * บันทึกเหตุการณ์ด้านความปลอดภัย (ข้อ 8 ของการตรวจความปลอดภัย) → ออกทาง logger.ts เป็น JSON บรรทัดเดียว (Vercel Logs อ่านได้)
 * รับเฉพาะช่องที่อนุญาตด้านล่าง: ห้ามใส่รหัสผ่าน token คีย์ หรือข้อมูลบัตร
 * ค้นใน log ด้วย msg ขึ้นต้น "security."
 *
 * เรียกจาก: users/login-guard.ts (ล็อกอิน) · common/router/router.ts (401/403/429, เข้าหลังบ้าน) · orders (ราคาไม่ตรง)
 */
export type SecurityEvent = 'login_failed' | 'login_success' | 'login_locked' | 'rate_limited' | 'admin_access' | 'unauthorized' | 'forbidden' | 'price_mismatch' | 'upload_rejected' | 'csrf_rejected';
export interface SecurityFields {
    ip?: string;
    userId?: string | null;
    /** อีเมลหรือชื่อผู้ใช้ที่พิมพ์มา (ตัดความยาว) */
    account?: string | null;
    method?: string;
    path?: string;
    /** รายละเอียดสั้นๆ ที่ไม่ใช่ความลับ เช่น ชื่อช่องที่ถูกส่งมา */
    detail?: string;
}
export declare function securityLog(event: SecurityEvent, f?: SecurityFields): void;
/**
 * หน้าเว็บส่งราคา/สถานะการจ่ายมากับคำสั่งซื้อ → ไม่ใช้ค่านั้น (schema ตัดทิ้งอยู่แล้ว) แต่บันทึกไว้ว่ามีคนลองแก้ราคา
 * เรียกจาก: orders/order.service.ts (checkout) · premium buy-now
 */
export declare function logIgnoredPriceFields(input: unknown, f: Omit<SecurityFields, 'detail'>): void;
