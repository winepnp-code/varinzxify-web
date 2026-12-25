import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const buyMembershipInput: z.ZodObject<{
    plan_code: z.ZodString;
    payment_method: z.ZodEnum<{
        bank_transfer: "bank_transfer";
        promptpay: "promptpay";
        truemoney: "truemoney";
    }>;
}, z.core.$strip>;
export declare const membershipService: {
    current(actor: Actor | null): Promise<{
        starts_at: string;
        expires_at: string | null;
        plan: {
            code: string;
            name: string;
            discount_percent: number;
            star_multiplier: number;
            perks: string[];
        };
    } | null>;
    /** สมัคร/ต่ออายุ VIP (เฉพาะลูกค้าปลีก ตัวแทนมีราคาส่งอยู่แล้ว) → สร้างคำสั่งซื้อชนิด membership แล้วเริ่มชำระเงิน */
    purchase(actor: Actor | null, input: unknown): Promise<{
        order_id: string;
        order_no: string;
        next: import("../payments").PaymentNext;
    }>;
};
