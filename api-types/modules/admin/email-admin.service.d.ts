import { z } from 'zod';
import type { Actor } from '../../common/guards/actor.guard';
/**
 * อีเมลถึงลูกค้า (หลังบ้าน → ตั้งค่า → อีเมลถึงลูกค้า · สิทธิ์ settings.manage)
 *   status = ช่องทางที่ใช้ (resend / smtp / ยังไม่ตั้ง) + ผู้ส่ง — ไม่คืนคีย์หรือรหัสผ่าน
 *   test   = ส่งอีเมลทดสอบ 1 ฉบับ → shared/mail/email.service.ts (deliver)
 * เรียกจาก: admin.controller.ts (GET /admin/email · POST /admin/email/test)
 */
export declare const emailTestInput: z.ZodObject<{
    to: z.ZodEmail;
}, z.core.$strip>;
export declare const emailAdminService: {
    status(actor: Actor | null): {
        provider: "resend" | "smtp" | null;
        from: string | null;
    };
    test(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
        provider: "resend" | "smtp" | null;
        to: string;
    }>;
};
