import { z } from 'zod';
/** POST /game-topup/orders — สั่งเติมเกมทันที (จ่ายด้วยยอดเงินในกระเป๋า ไม่ผ่านตะกร้า) */
export declare const gameTopupOrderInput: z.ZodObject<{
    variant_id: z.ZodUUID;
    player_uid: z.ZodString;
    player_server: z.ZodOptional<z.ZodString>;
    coupon_code: z.ZodOptional<z.ZodString>;
    idempotency_key: z.ZodString;
}, z.core.$strip>;
/** POST /admin/game-topup/import — นำเกมจาก wePAY มาเป็นสินค้า (ซ้ำ = อัปเดตแพ็กเกจ/ราคา) */
export declare const gameTopupImportInput: z.ZodObject<{
    company_id: z.ZodString;
    category_id: z.ZodOptional<z.ZodUUID>;
    markup_percent: z.ZodOptional<z.ZodNumber>;
    status: z.ZodDefault<z.ZodEnum<{
        active: "active";
        draft: "draft";
    }>>;
}, z.core.$strip>;
/** POST /admin/game-topup/jobs/:item — แอดมินจัดการงานที่ค้างตรวจ */
export declare const gameTopupJobAction: z.ZodObject<{
    action: z.ZodEnum<{
        refund: "refund";
        retry: "retry";
        succeed: "succeed";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type GameTopupOrderInput = z.infer<typeof gameTopupOrderInput>;
export type GameTopupImportInput = z.infer<typeof gameTopupImportInput>;
