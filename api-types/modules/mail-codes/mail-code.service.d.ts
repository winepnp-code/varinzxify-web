/**
 * รับรหัสยืนยันจากอีเมล — ลูกค้าเลือกบริการ + กรอกอีเมลบัญชี → รหัส/ลิงก์ยืนยันล่าสุด
 *
 *   หน้าร้าน: GET /mail-codes (บริการที่เปิด) · POST /mail-codes/lookup { service, email }
 *   หลังบ้าน: /admin/mail-codes/inbox (ตั้งกล่องอีเมล บันทึกแล้วล็อก) · /admin/mail-codes/lookups (ประวัติค้น)
 *
 * สิทธิ์ค้น (ค่าตั้ง mail_codes.public_access):
 *   ปิด (ค่าเริ่มต้น) = ต้องเข้าสู่ระบบ และอีเมลนั้นต้องอยู่ในบัญชีที่ร้านส่งมอบให้ลูกค้าคนนี้ (ยังไม่หมดอายุ)
 *   เปิด = ใครก็ค้นได้ (จำกัดโดเมนอีเมลด้วย email_domains ได้)
 * ทุกครั้งบันทึกใน mail_code_lookups · ส่งกลับแค่รหัส/ลิงก์ ไม่ส่งเนื้อหาอีเมล
 */
import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const UNLOCK_PHRASE = "\u0E1B\u0E25\u0E14\u0E25\u0E47\u0E2D\u0E01";
export type MailCodeSettings = {
    enabled: boolean;
    public_access: boolean;
    window_minutes: number;
    email_domains: string;
} & Record<string, unknown>;
export declare function mailCodeSettings(): Promise<MailCodeSettings>;
export declare const mailInboxInput: z.ZodObject<{
    host: z.ZodString;
    port: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    secure: z.ZodDefault<z.ZodBoolean>;
    username: z.ZodString;
    password: z.ZodString;
    mailbox: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export declare const mailCodeService: {
    /** GET /mail-codes — หน้า /code: เปิดไหม ต้องเข้าสู่ระบบไหม บริการไหนใช้ได้ */
    config(): Promise<{
        enabled: boolean;
        login_required: boolean;
        window_minutes: number;
        services: {
            key: import("./mail-code.registry").MailServiceKey;
            label: string;
            hint: string;
        }[];
    }>;
    /** POST /mail-codes/lookup — ค้นรหัส/ลิงก์ล่าสุดของบริการนี้ที่ส่งถึงอีเมลนี้ */
    lookup(actor: Actor | null, input: unknown, ip: string): Promise<{
        found: true;
        service: string;
        code: string | null;
        link: string | null;
        received_at: string;
        expires_at: string;
        message?: undefined;
    } | {
        found: false;
        service: string;
        code: null;
        link: null;
        received_at: null;
        expires_at: null;
        message: string;
    }>;
    /** GET /admin/mail-codes/inbox — ไม่คืนรหัสผ่าน */
    inboxStatus(actor: Actor | null): Promise<{
        configured: boolean;
        host: string | null;
        port: number | null;
        secure: boolean;
        username: string | null;
        mailbox: string | null;
        locked: boolean;
        locked_at: string | null;
        updated_at: string | null;
        can_edit: boolean;
        unlock_phrase: string;
    }>;
    /** PUT /admin/mail-codes/inbox — บันทึกแล้วล็อกทันที (super_admin) */
    saveInbox(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        locked: boolean;
    }>;
    /** POST /admin/mail-codes/inbox/unlock — ต้องพิมพ์ "ปลดล็อก" (super_admin) + แจ้งเตือน super_admin ทุกคน */
    unlockInbox(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        locked: boolean;
    }>;
    /** POST /admin/mail-codes/inbox/test — ล็อกอิน IMAP จริง */
    testInbox(actor: Actor | null): Promise<{
        ok: boolean;
        message: string;
    }>;
    /** GET /admin/mail-codes/lookups — ประวัติค้นรหัสล่าสุด 100 รายการ */
    lookups(actor: Actor | null): Promise<{
        id: number;
        user_id: string | null;
        email: string;
        service: string;
        result: 'found' | 'not_found' | 'denied' | 'error';
        ip: string | null;
        created_at: string;
    }[]>;
};
