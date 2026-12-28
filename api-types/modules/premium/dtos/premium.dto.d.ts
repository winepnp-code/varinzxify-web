import { z } from 'zod';
/**
 * ชนิดช่องของแม่แบบฟอร์มแอปพรีเมียม (หน้าเว็บมีชื่อไทย/ไอคอนของตัวเองใน lib/premium.ts — ต้องตรงกัน)
 *   secret = ค่าความลับ แสดงเฉพาะเจ้าของออเดอร์/แอดมิน และไม่คัดลอกเมื่อ "คัดลอกฟอร์ม"
 */
export declare const FIELD_KINDS: {
    readonly email: {
        readonly label: 'อีเมล';
        readonly secret: false;
        readonly buyer: true;
    };
    readonly password: {
        readonly label: 'รหัสผ่าน';
        readonly secret: true;
        readonly buyer: false;
    };
    readonly slot: {
        readonly label: 'จอ/ที่';
        readonly secret: false;
        readonly buyer: false;
    };
    readonly pin: {
        readonly label: 'PIN';
        readonly secret: true;
        readonly buyer: false;
    };
    readonly expires_at: {
        readonly label: 'วันและเวลาหมดอายุ';
        readonly secret: false;
        readonly buyer: false;
    };
    readonly invite_link: {
        readonly label: 'ลิงก์เชิญ';
        readonly secret: true;
        readonly buyer: false;
    };
    readonly link_expires_at: {
        readonly label: 'วันหมดอายุลิงก์';
        readonly secret: false;
        readonly buyer: false;
    };
    readonly code: {
        readonly label: 'โค้ดเปิดใช้งาน';
        readonly secret: true;
        readonly buyer: false;
    };
    readonly note: {
        readonly label: 'หมายเหตุสำหรับลูกค้า';
        readonly secret: false;
        readonly buyer: true;
    };
    readonly text: {
        readonly label: 'ข้อความ';
        readonly secret: false;
        readonly buyer: true;
    };
};
export type FieldKind = keyof typeof FIELD_KINDS;
export declare const FIELD_KIND_KEYS: [FieldKind, ...FieldKind[]];
export declare const isSecretKind: (k: string) => boolean;
/**
 * 1 ช่องของแม่แบบ
 *   audience: stock = แอดมินกรอกตอนเพิ่มสต๊อก · buyer = ลูกค้ากรอกก่อนซื้อ (เช่น อีเมลลูกค้าสำหรับเปิดสิทธิ์)
 *   deliver : ช่อง stock ที่ส่งให้ลูกค้าหลังซื้อ (ปิด = ใช้ในหลังบ้านเท่านั้น)
 *   per_slot: PIN แยกตามจอ
 */
export declare const templateField: z.ZodObject<{
    key: z.ZodString;
    kind: z.ZodEnum<{
        code: "code";
        email: "email";
        expires_at: "expires_at";
        invite_link: "invite_link";
        link_expires_at: "link_expires_at";
        note: "note";
        password: "password";
        pin: "pin";
        slot: "slot";
        text: "text";
    }>;
    label: z.ZodString;
    required: z.ZodDefault<z.ZodBoolean>;
    audience: z.ZodDefault<z.ZodEnum<{
        buyer: "buyer";
        stock: "stock";
    }>>;
    deliver: z.ZodDefault<z.ZodBoolean>;
    per_slot: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export type TemplateField = z.infer<typeof templateField>;
export declare const formTemplateInput: z.ZodObject<{
    name: z.ZodString;
    fields: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        kind: z.ZodEnum<{
            code: "code";
            email: "email";
            expires_at: "expires_at";
            invite_link: "invite_link";
            link_expires_at: "link_expires_at";
            note: "note";
            password: "password";
            pin: "pin";
            slot: "slot";
            text: "text";
        }>;
        label: z.ZodString;
        required: z.ZodDefault<z.ZodBoolean>;
        audience: z.ZodDefault<z.ZodEnum<{
            buyer: "buyer";
            stock: "stock";
        }>>;
        deliver: z.ZodDefault<z.ZodBoolean>;
        per_slot: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type FormTemplateInput = z.input<typeof formTemplateInput>;
/** PUT /admin/premium/variants/:id/setup — ผูกแพ็กเกจกับแม่แบบ + กฎ (เรียงตามลำดับที่ส่ง) */
export declare const variantSetupInput: z.ZodObject<{
    form_template_id: z.ZodNullable<z.ZodUUID>;
    rule_set_ids: z.ZodDefault<z.ZodArray<z.ZodUUID>>;
    expiry_mode: z.ZodDefault<z.ZodEnum<{
        fixed: "fixed";
        from_paid: "from_paid";
        none: "none";
    }>>;
    claim_days: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
    claim_replacement_limit: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_price_satang: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_quota: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    reseller_quota_period: z.ZodOptional<z.ZodEnum<{
        day: "day";
        month: "month";
    }>>;
    provider_connector_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
}, z.core.$strip>;
/** คีย์ของช่องหมายเหตุในข้อมูลที่ส่งให้ลูกค้า (premium.stock.ts → premium.service.ts delivery) */
export declare const USAGE_RULE_KEY = "usage_rule";
/** 1 ฟอร์ม = 1 ชุด · slots ว่าง = "ไม่มีหมายเลขจอ" (สร้าง 1 หน่วย) */
export declare const stockFormInput: z.ZodObject<{
    client_key: z.ZodString;
    values: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    slots: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
    pins: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** POST /admin/premium/stock — เพิ่มสต๊อกหลายฟอร์มในรอบรับเข้าเดียว (dry_run = ดูสรุปก่อนบันทึก) */
export declare const stockSaveInput: z.ZodObject<{
    variant_id: z.ZodUUID;
    form_template_id: z.ZodOptional<z.ZodUUID>;
    dry_run: z.ZodDefault<z.ZodBoolean>;
    receipt: z.ZodObject<{
        client_key: z.ZodString;
        received_at: z.ZodOptional<z.ZodISODate>;
        source: z.ZodOptional<z.ZodString>;
        cost_satang: z.ZodDefault<z.ZodNumber>;
        note: z.ZodOptional<z.ZodString>;
        customer_note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    forms: z.ZodArray<z.ZodObject<{
        client_key: z.ZodString;
        values: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
        slots: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
        pins: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    allow_duplicates: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export type StockSaveInput = z.input<typeof stockSaveInput>;
/** PUT /admin/premium/sets/:id — แก้ข้อมูลชุด (ทุกจอ รวมที่ขายแล้ว) */
export declare const setUpdateInput: z.ZodObject<{
    values: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    pins: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** POST /admin/premium/sets/:id/pause — พักขาย/เปิดขายทั้งชุด */
export declare const setPauseInput: z.ZodObject<{
    paused: z.ZodBoolean;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** POST /admin/premium/sets/:id/notify — แจ้งลูกค้าทุกคนที่ได้หน่วยจากชุดนี้ (แจ้งเตือนในเว็บ) */
export declare const setNotifyInput: z.ZodObject<{
    title: z.ZodString;
    message: z.ZodString;
}, z.core.$strip>;
/** POST /premium/units/:id/claim — ลูกค้าแจ้งว่าหน่วยที่ได้รับใช้งานไม่ได้ */
export declare const unitClaimInput: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
/** POST /admin/premium/claims/:id/replace — แอดมินส่งหน่วยใหม่แทนหน่วยที่แจ้งเคลม (unit_id ว่าง = ระบบเลือกจอว่างให้) */
export declare const claimReplaceInput: z.ZodObject<{
    unit_id: z.ZodOptional<z.ZodNullable<z.ZodUUID>>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** POST /admin/premium/claims/:id/reject — ไม่อนุมัติ (หน่วยเดิมกลับมาให้ลูกค้าใช้) */
export declare const claimRejectInput: z.ZodObject<{
    note: z.ZodString;
}, z.core.$strip>;
/**
 * POST /admin/premium/units/bulk — อัปเดตสต๊อกหลายรายการ
 *   pause = ว่าง/ร่าง → พักขาย · resume = พักขาย → ว่าง (ข้อมูลไม่ครบ = ร่าง)
 *   reviewed = จอเดิมที่รอตรวจ (ไม่มีเคลมค้าง) → ว่าง ขายต่อได้ · void = ยกเลิกจอ (ไม่ขายอีก)
 *   (วันหมดอายุเป็นของทั้งชุด → แก้ที่ "แก้ข้อมูลชุด")
 */
export declare const BULK_ACTIONS: readonly ['pause', 'resume', 'reviewed', 'void'];
export declare const unitsBulkInput: z.ZodObject<{
    ids: z.ZodArray<z.ZodUUID>;
    action: z.ZodEnum<{
        pause: "pause";
        resume: "resume";
        reviewed: "reviewed";
        void: "void";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** POST /premium/buy — ซื้อทันทีด้วยยอดเงิน (idempotency_key ใหม่ต่อการตั้งใจซื้อ 1 ครั้ง) */
export declare const buyNowInput: z.ZodObject<{
    variant_id: z.ZodUUID;
    quantity: z.ZodNumber;
    inputs: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    idempotency_key: z.ZodString;
}, z.core.$strip>;
/** ระยะ 3: จ่ายตรง QR/บัตร (ไม่ใช้ยอดเงิน) — card_token จาก Omise.js หน้าเว็บ (ไม่มีเลขบัตรผ่าน API เรา) */
export declare const directBuyInput: z.ZodObject<{
    variant_id: z.ZodUUID;
    quantity: z.ZodNumber;
    inputs: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    idempotency_key: z.ZodString;
    method: z.ZodEnum<{
        card: "card";
        promptpay: "promptpay";
    }>;
    card_token: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ระยะ 3: ต่ออายุจอเดิมด้วยยอดเงิน */
export declare const renewInput: z.ZodObject<{
    idempotency_key: z.ZodString;
}, z.core.$strip>;
/** ระยะ 3: คืนเงินเป็นยอดเงินให้รายการที่ส่งไม่ได้ (หลังบ้าน) */
export declare const itemRefundInput: z.ZodObject<{
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ค่าที่เข้ารหัสเก็บในแต่ละหน่วย (inventory.secret_ciphertext) — ใช้รูปแบบ version 1 เดิม + key/kind/slot */
export declare const premiumUnitPayload: z.ZodObject<{
    version: z.ZodLiteral<1>;
    slot: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    fields: z.ZodArray<z.ZodObject<{
        key: z.ZodOptional<z.ZodString>;
        kind: z.ZodOptional<z.ZodString>;
        label: z.ZodString;
        value: z.ZodString;
    }, z.core.$strip>>;
    text: z.ZodString;
}, z.core.$strip>;
export type PremiumUnitPayload = z.infer<typeof premiumUnitPayload>;
