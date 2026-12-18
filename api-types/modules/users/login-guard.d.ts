/**
 * ด่านกันสุ่มรหัสผ่าน (ใช้กับ POST /auth/login ใน user.service.ts)
 * - นับเฉพาะครั้งที่รหัสผิด: ต่อบัญชี 5 ครั้ง / 15 นาที · ต่อ IP 20 ครั้ง / 15 นาที (LIMITS ใน rate-limit.guard.ts)
 * - ระหว่างโดนล็อกตอบ 429 ทุกครั้ง แม้รหัสถูก (เช็กก่อนตรวจรหัสเสมอ)
 * - key ของบัญชี = อีเมลตัวพิมพ์เล็ก (ล็อกอินด้วยชื่อผู้ใช้ที่หาอีเมลเจอก็นับรวมที่อีเมลเดียวกัน)
 */
export declare function assertLoginAllowed(account: string, ip: string): Promise<void>;
/** รหัสผิด 1 ครั้ง → นับทั้งบัญชีและ IP แล้วบันทึก log (ไม่บันทึกรหัสที่พิมพ์มา) */
export declare function recordLoginFailure(account: string, ip: string): Promise<void>;
