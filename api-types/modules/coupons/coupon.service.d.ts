import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const couponPreviewInput: z.ZodObject<{
    code: z.ZodString;
    subtotal_satang: z.ZodNumber;
}, z.core.$strip>;
export declare const couponService: {
    /** ตรวจคูปองก่อนชำระ (คำนวณจริงอีกครั้งใน place_order) */
    preview(actor: Actor | null, input: unknown): Promise<{
        valid: boolean;
        discount_satang: number;
    }>;
    mine(actor: Actor | null): Promise<{
        id: string;
        used: boolean;
    }[]>;
};
