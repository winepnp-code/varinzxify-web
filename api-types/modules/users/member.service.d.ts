import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const memberUpdate: z.ZodObject<{
    display_name: z.ZodString;
    email: z.ZodEmail;
    phone: z.ZodUnion<[z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodPipe<z.ZodLiteral<"">, z.ZodTransform<null, "">>]>;
}, z.core.$strip>;
export declare const memberPassword: z.ZodObject<{
    password: z.ZodString;
}, z.core.$strip>;
export declare const memberBan: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
/** หลังบ้าน: แก้ข้อมูล เปลี่ยนรหัสผ่าน ระงับ/ปลดระงับบัญชีสมาชิก */
export declare const memberService: {
    update(actor: Actor | null, id: string, input: unknown): Promise<null>;
    setPassword(actor: Actor | null, id: string, input: unknown): Promise<{
        ok: boolean;
    }>;
    ban(actor: Actor | null, id: string, input: unknown): Promise<null>;
    unban(actor: Actor | null, id: string): Promise<null>;
    /**
     * ตั้ง/ยกเลิกตัวแทน (role reseller) → ใช้ราคาตัวแทน + โควตาของแอปพรีเมียม (migration 20261223000100_premium_phase3.sql)
     * เรียกจาก: POST /admin/customers/:id/reseller { reseller } (admin.controller.ts) · หน้าสมาชิกหลังบ้าน
     */
    setReseller(actor: Actor | null, id: string, input: unknown): Promise<{
        reseller: boolean;
    }>;
};
