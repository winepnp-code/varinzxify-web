import { z } from 'zod';
/** POST /partner/v1/orders — ราคาคิดจากฐานข้อมูลเสมอ ไม่รับราคาจากพาร์ทเนอร์ */
export declare const partnerOrderInput: z.ZodObject<{
    package: z.ZodString;
    player_uid: z.ZodString;
    player_server: z.ZodOptional<z.ZodString>;
    reference: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ค่า header Idempotency-Key: ส่งซ้ำด้วยค่าเดิม = คำสั่งซื้อเดิม ไม่ตัดเงินซ้ำ */
export declare const idempotencyKey: z.ZodString;
/** POST /admin/partners — เปิดให้เว็บเช่า 1 เว็บ ผูกกับบัญชีสมาชิกที่ใช้จ่ายเงิน */
export declare const partnerCreateInput: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodPipe<z.ZodEmail, z.ZodTransform<string, string>>;
}, z.core.$strip>;
export declare const partnerActiveInput: z.ZodObject<{
    active: z.ZodBoolean;
}, z.core.$strip>;
