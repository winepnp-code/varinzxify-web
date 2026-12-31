import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
import type { CartOwner } from '../cart/types/cart.type';
export declare const couponPreviewInput: z.ZodObject<{
    code: z.ZodString;
}, z.core.$strip>;
export declare const couponService: {
    /**
     * ตรวจคูปองก่อนชำระ จากตะกร้าจริงของลูกค้า (ไม่เชื่อยอดจากหน้าเว็บ)
     * ใช้ coupon_quote ตัวเดียวกับ place_order ยอดจึงตรงกัน · ส่งกลับแค่ส่วนลด ไม่มีต้นทุน/กำไร
     */
    preview(actor: Actor | null, owner: CartOwner | null, input: unknown): Promise<{
        valid: boolean;
        discount_satang: number;
    }>;
    mine(actor: Actor | null): Promise<{
        id: string;
        used: boolean;
    }[]>;
};
