import { z } from 'zod';
/** POST /game-topup/orders — สั่งเติมเกม/เติมมือถือ/ซื้อบัตร/จ่ายบิลทันที (จ่ายด้วยยอดเงินในกระเป๋า ไม่ผ่านตะกร้า)
 *  player_uid: เกม = UID · มือถือ = เบอร์ 10 หลัก · บัตร = ไม่ต้องส่ง (service ใส่ 'CARD' ให้) */
export declare const gameTopupOrderInput: z.ZodObject<{
    variant_id: z.ZodUUID;
    player_uid: z.ZodOptional<z.ZodString>;
    player_server: z.ZodOptional<z.ZodString>;
    coupon_code: z.ZodOptional<z.ZodString>;
    bill_amount: z.ZodOptional<z.ZodNumber>;
    bill_ref1: z.ZodOptional<z.ZodString>;
    bill_ref2: z.ZodOptional<z.ZodString>;
    bill_ref3: z.ZodOptional<z.ZodString>;
    idempotency_key: z.ZodString;
}, z.core.$strip>;
/** POST /admin/game-topup/import — นำค่ายจาก wePAY มาเป็นสินค้า (ซ้ำ = อัปเดตแพ็กเกจ/ราคา) */
export declare const gameTopupImportInput: z.ZodObject<{
    type: z.ZodDefault<z.ZodEnum<{
        billpay: "billpay";
        cashcard: "cashcard";
        gtopup: "gtopup";
        mtopup: "mtopup";
    }>>;
    company_id: z.ZodString;
    category_id: z.ZodOptional<z.ZodUUID>;
    markup_percent: z.ZodOptional<z.ZodNumber>;
    amounts: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
    status: z.ZodDefault<z.ZodEnum<{
        active: "active";
        draft: "draft";
    }>>;
}, z.core.$strip>;
/** PUT /admin/game-topup/pricing — ตั้งกฎกำไร ทั้งประเภท (company_id "*") หรือรายค่าย · reset = ลบกฎรายค่าย */
export declare const topupPricingInput: z.ZodUnion<readonly [z.ZodObject<{
    mode: z.ZodEnum<{
        cost_plus: "cost_plus";
        face_plus: "face_plus";
    }>;
    markup_percent: z.ZodDefault<z.ZodNumber>;
    markup_baht: z.ZodDefault<z.ZodNumber>;
    round: z.ZodDefault<z.ZodEnum<{
        baht: "baht";
        five: "five";
        none: "none";
    }>>;
    cap_at_face: z.ZodDefault<z.ZodBoolean>;
    agent_markup_percent: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    agent_markup_baht: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    type: z.ZodEnum<{
        billpay: "billpay";
        cashcard: "cashcard";
        gtopup: "gtopup";
        mtopup: "mtopup";
    }>;
    company_id: z.ZodUnion<readonly [z.ZodLiteral<"*">, z.ZodString]>;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodEnum<{
        billpay: "billpay";
        cashcard: "cashcard";
        gtopup: "gtopup";
        mtopup: "mtopup";
    }>;
    company_id: z.ZodString;
    reset: z.ZodLiteral<true>;
}, z.core.$strip>]>;
/** PUT /admin/game-topup/rates — แอดมินกรอกส่วนลด wePAY เอง (สำรองเมื่อ wePAY ไม่คืนค่า) · null = กลับไปใช้ค่าที่ซิงก์ */
export declare const topupRateInput: z.ZodObject<{
    type: z.ZodEnum<{
        billpay: "billpay";
        cashcard: "cashcard";
        gtopup: "gtopup";
        mtopup: "mtopup";
    }>;
    company_id: z.ZodString;
    discount_percent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>;
/** PUT /admin/game-topup/route — สลับช่องทางเติมของเกมที่นำเข้าแล้ว (เฉพาะประเภทเติมเกม) */
export declare const topupRouteInput: z.ZodObject<{
    company_ids: z.ZodArray<z.ZodString>;
    route: z.ZodEnum<{
        seller: "seller";
        wepay: "wepay";
    }>;
}, z.core.$strip>;
/** POST /admin/game-topup/jobs/:item — แอดมินจัดการงานที่ค้างตรวจ */
export declare const gameTopupJobAction: z.ZodObject<{
    action: z.ZodEnum<{
        refund: "refund";
        retry: "retry";
        succeed: "succeed";
    }>;
    note: z.ZodOptional<z.ZodString>;
    cost_baht: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type GameTopupOrderInput = z.infer<typeof gameTopupOrderInput>;
export type GameTopupImportInput = z.input<typeof gameTopupImportInput>;
export type TopupPricingInput = z.input<typeof topupPricingInput>;
export type TopupRateInput = z.input<typeof topupRateInput>;
