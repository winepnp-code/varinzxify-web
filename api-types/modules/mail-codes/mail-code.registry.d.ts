/**
 * ทะเบียนบริการที่รับรหัสยืนยันจากอีเมลได้ + วิธีดึง "รหัส" / "ลิงก์ยืนยัน" ออกจากอีเมล
 *
 * เพิ่มบริการใหม่ = เพิ่ม 1 รายการใน MAIL_SERVICES + ช่องเปิด/ปิดใน settingSchemas.mail_codes (settings.dto.ts)
 * ใช้ที่: mail-code.service.ts (ค้นรหัส) · หน้าเว็บ /code อ่านรายการผ่าน API GET /mail-codes
 *
 * กติกาความปลอดภัย: ส่งกลับเฉพาะรหัสตัวเลข และลิงก์ที่อยู่ใน allowlist ของบริการเท่านั้น
 * ลิงก์รีเซ็ตรหัสผ่าน / เปลี่ยนอีเมล / จัดการบัญชี / ยกเลิกสมาชิก ไม่ส่งให้ลูกค้าเด็ดขาด (BLOCKED_LINK)
 */
export type MailServiceKey = 'netflix' | 'disney_plus' | 'trueid' | 'chatgpt' | 'hbo_max' | 'prime_video';
export type MailService = {
    key: MailServiceKey;
    label: string;
    /** โดเมนผู้ส่งที่เชื่อ (เทียบท้ายโดเมนของอีเมลผู้ส่ง) */
    senders: string[];
    /** จำนวนหลักของรหัส [ต่ำสุด, สูงสุด] */
    digits: [number, number];
    /** ลิงก์ยืนยันที่ส่งให้ลูกค้าได้ (เช่น Netflix ยืนยันครัวเรือน) */
    links: RegExp[];
    /** คำแนะนำสั้นๆ ที่หน้า /code */
    hint: string;
};
export declare const MAIL_SERVICES: MailService[];
export declare const mailService: (key: string) => MailService | undefined;
/** อีเมลผู้ส่งมาจากบริการนี้จริงไหม (เทียบโดเมนแบบตรงหรือเป็น subdomain) */
export declare function fromService(service: MailService, from: string): boolean;
/** แปลง HTML เป็นข้อความ (พอสำหรับหารหัส) */
export declare function htmlToText(html: string): string;
/** หารหัสตัวเลขที่อยู่ใกล้คำว่า code / รหัส / OTP ที่สุด (หัวเรื่องก่อน แล้วค่อยเนื้อหา) */
export declare function extractCode(service: MailService, subject: string, text: string): string | null;
/** หาลิงก์ยืนยันที่อยู่ใน allowlist ของบริการ (ไม่เอาลิงก์ต้องห้าม) */
export declare function extractLink(service: MailService, html: string, text: string): string | null;
