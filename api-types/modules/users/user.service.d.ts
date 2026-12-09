import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const profileUpdate: z.ZodObject<{
    display_name: z.ZodString;
    phone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    marketing_consent: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
/** ยอดซื้อที่ชำระแล้วต่อคน (เฉพาะคนในหน้านั้น) */
export declare function spentByUser(ids: string[]): Promise<Map<string, {
    total: number;
    count: number;
}>>;
export declare const userService: {
    me(actor: Actor | null): Promise<null>;
    updateMe(actor: Actor | null, input: unknown): Promise<null>;
    /** สินค้าที่ชอบของผู้ใช้ปัจจุบัน */
    favorites(actor: Actor | null): Promise<{
        product: {
            slug: string;
            name: string;
        } | null;
    }[]>;
    /** แอดมิน: รายชื่อสมาชิก + ยอดเงินคงเหลือ + ยอดซื้อสะสม (ค้นหาด้วยรหัส ชื่อ อีเมล เบอร์) */
    search(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: {
            id: string;
            total_spent_satang: number;
            order_count: number;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
