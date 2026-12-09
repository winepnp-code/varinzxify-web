import { type Actor } from '../../common/guards/actor.guard';
type Variant = {
    id: string;
    name: string;
    product_id: string;
    form_template_id: string | null;
    rule_set_ids: string[];
    expiry_mode: 'none' | 'fixed' | 'from_paid';
    claim_days: number | null;
    duration_days: number | null;
    delivery_mode: string;
    sale_type: string;
};
type Rule = {
    id: string;
    title: string;
    body: string;
    phase: 'before' | 'after' | 'both';
    version: number;
    active: boolean;
};
type Duplicate = {
    form_no: number;
    slot: number | null;
    label: string;
    value: string;
    where: 'batch' | 'stock';
};
export declare const premiumService: {
    templates(actor: Actor | null): Promise<{
        fields: any;
        id: any;
        name: any;
        updated_at: any;
    }[]>;
    saveTemplate(actor: Actor | null, input: unknown, id?: string): Promise<null>;
    deleteTemplate(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /** GET /admin/premium/variants — รายการแพ็กเกจทั้งหมด (ไว้เลือกในหน้าหลังบ้าน) + สต๊อกพร้อมขาย */
    variants(actor: Actor | null): Promise<{
        id: string;
        name: string;
        product_id: string;
        product_name: string;
        delivery_mode: string;
        sale_type: string;
        premium: boolean;
        price_satang: number;
        active: boolean;
        available: number;
    }[]>;
    variantSetup(actor: Actor | null, variantId: string): Promise<{
        variant: Variant;
        product: {
            id: any;
            name: any;
            slug: any;
        } | null;
        rules: {
            active: any;
            id: any;
            phase: any;
            title: any;
            version: any;
        }[];
        templates: {
            fields: any;
            id: any;
            name: any;
        }[];
        selected_rules: Rule[];
    }>;
    saveVariantSetup(actor: Actor | null, variantId: string, input: unknown): Promise<{
        ok: boolean;
    }>;
    saveStock(actor: Actor | null, input: unknown): Promise<{
        dry_run: boolean;
        summary: {
            forms: number;
            units: number;
            ready: number;
            draft: number;
            problems: {
                form_no: number;
                message: string;
            }[];
            duplicates: Duplicate[];
        };
        saved?: undefined;
    } | {
        dry_run: boolean;
        summary: {
            forms: number;
            units: number;
            ready: number;
            draft: number;
            problems: {
                form_no: number;
                message: string;
            }[];
            duplicates: Duplicate[];
        };
        saved: Record<string, unknown>;
    }>;
    /** รอบรับเข้าของแพ็กเกจ (ใช้กรอง + คัดลอกรอบรับเข้า) */
    receipts(actor: Actor | null, variantId: string): Promise<{
        id: string;
        forms: {
            slots: number[];
            values: {
                [k: string]: string;
            };
        }[];
    }[]>;
    /** รายการหน่วยรายจอ + กรองตาม รอบรับเข้า / สถานะ / วันหมดอายุ */
    units(actor: Actor | null, q: {
        variant?: string;
        receipt?: string;
        status?: string;
        expires_before?: string;
    }): Promise<{
        counts: Record<string, number>;
        sets: {
            id: string;
            units: {
                set_id: string;
                status: string;
            }[];
        }[];
    }>;
    /** ข้อมูลชุด (ค่าที่กรอก) สำหรับแก้ไข — แอดมิน inventory.manage เท่านั้น */
    set(actor: Actor | null, setId: string): Promise<{
        data: any;
        events: {
            created_at: any;
            id: any;
            inventory_id: any;
            kind: any;
            note: any;
            order_id: any;
        }[];
    }>;
    /** แก้ข้อมูลชุด: เข้ารหัสใหม่เฉพาะหน่วยที่ยังไม่ขาย (ร่าง ↔ พร้อมขายตามความครบ · พักไว้คงพัก) */
    updateSet(actor: Actor | null, setId: string, input: unknown): Promise<{
        changed: number;
    }>;
    /** พักขาย/เปิดขายทั้งชุด + ออเดอร์ที่เคยได้หน่วยจากชุดนี้ (ไว้ตามแจ้งลูกค้า) */
    pauseSet(actor: Actor | null, setId: string, input: unknown): Promise<{
        units: number;
        affected_orders: {
            id?: string | undefined;
            order_no?: string | undefined;
            email?: string | undefined;
            status?: string | undefined;
            paid_at?: string | undefined;
            slot: number | null;
        }[];
    }>;
    /** แจ้งลูกค้าทุกคนที่เคยได้หน่วยจากชุดนี้ (แจ้งเตือนในเว็บ ลิงก์ไปออเดอร์) — ข้อความไม่ใส่ค่าความลับ */
    notifySet(actor: Actor | null, setId: string, input: unknown): Promise<{
        notified: number;
    }>;
    affectedOrders(setId: string): Promise<{
        id?: string | undefined;
        order_no?: string | undefined;
        email?: string | undefined;
        status?: string | undefined;
        paid_at?: string | undefined;
        slot: number | null;
    }[]>;
    /** คัดลอกสินค้าเป็นฉบับร่าง (แพ็กเกจ + ราคา + แม่แบบ + กฎ) — ไม่คัดลอกสต๊อก/รูป */
    copyProduct(actor: Actor | null, productId: string): Promise<{
        id: string;
        slug: string;
        variants: number;
    }>;
    /** GET /premium/products/:id — ข้อมูลก่อนซื้อของแพ็กเกจพรีเมียม (ช่องที่ลูกค้ากรอก + กฎก่อนซื้อ + จำนวนพร้อมขาย) */
    productInfo(productId: string): Promise<{
        variant_id: string;
        available: number;
        expiry_mode: "fixed" | "from_paid" | "none";
        duration_days: number | null;
        claim_days: number | null;
        buyer_fields: {
            key: string;
            kind: "code" | "email" | "expires_at" | "invite_link" | "link_expires_at" | "note" | "password" | "pin" | "slot" | "text";
            label: string;
            required: boolean;
        }[];
        delivers: {
            kind: "code" | "email" | "expires_at" | "invite_link" | "link_expires_at" | "note" | "password" | "pin" | "slot" | "text";
            label: string;
        }[];
        rules: {
            title: string;
            body: string;
        }[];
    }[]>;
    /** POST /premium/buy — ซื้อทันที (ทุกขั้นในฐานข้อมูล buy_now ธุรกรรมเดียว) */
    buy(actor: Actor | null, input: unknown, ip: string): Promise<{
        order_id: string;
        order_no: string;
        status: string;
        amount_satang: number;
        existing: boolean;
    }>;
    /** GET /admin/premium/claims?status= — รายการเคลม + สิทธิ์เดิม/ใหม่ (ไม่มีค่าความลับ) */
    claims(actor: Actor | null, status?: string): Promise<{
        id: string;
        status: string;
        reason: string;
        admin_note: string | null;
        created_at: string;
        decided_at: string | null;
        order_id: string;
        order_no: string;
        email: string;
        product_name: string;
        variant_name: string;
        variant_id: string | null;
        old_slot: number | null;
        new_slot: number | null;
    }[]>;
    /** POST /admin/premium/claims/:id/replace — เปลี่ยนเฉพาะหน่วยที่แจ้ง (DB premium_replace_claim) */
    replaceClaim(actor: Actor | null, claimId: string, input: unknown): Promise<{
        replacement_id: string;
        slot: number | null;
        order_id: string;
    }>;
    /** POST /admin/premium/claims/:id/reject — ไม่อนุมัติ หน่วยเดิมกลับมาใช้ได้ (DB premium_reject_claim) */
    rejectClaim(actor: Actor | null, claimId: string, input: unknown): Promise<{
        order_id: string;
    }>;
    /** POST /admin/premium/units/bulk — อัปเดตหลายจอ: เปลี่ยนเฉพาะจอที่สถานะเข้าเงื่อนไข ที่เหลือข้าม */
    bulkUnits(actor: Actor | null, input: unknown): Promise<{
        changed: number;
        skipped: number;
    }>;
    /** POST /admin/premium/outbox/:id/retry — ส่งแจ้งเตือนของออเดอร์เดิมใหม่ (ไม่หักเงิน/ไม่ตัดสต๊อกซ้ำ) */
    retryOutbox(actor: Actor | null, id: string): Promise<{
        status: string;
        attempts: number;
    }>;
    /**
     * GET /admin/premium/worklist — หน้ารวมงานค้าง 4 หมวด (คำนวณสดทุกครั้ง จัดการเสร็จแล้วหายเอง)
     *   problems = ส่งแจ้งเตือนไม่สำเร็จ / ลองใหม่อยู่ · claims = เคลมรอตรวจ + จอเดิมรอตรวจ
     *   low_stock = จอว่าง ≤ เกณฑ์ · expiring = ชุดหมดอายุใน 7 วัน
     */
    worklist(actor: Actor | null): Promise<{
        problems: {
            id: string;
            order_id: string;
            order_no: string;
            status: string;
            attempts: number;
            error: string | null;
            next_at: string | null;
            created_at: string;
        }[];
        claims: {
            id: string;
            status: string;
            reason: string;
            admin_note: string | null;
            created_at: string;
            decided_at: string | null;
            order_id: string;
            order_no: string;
            email: string;
            product_name: string;
            variant_name: string;
            variant_id: string | null;
            old_slot: number | null;
            new_slot: number | null;
        }[];
        review_units: {
            id: string;
            slot: number | null;
            set_id: string;
            variant_id: string;
            name: string;
        }[];
        low_stock: {
            variant_id: string;
            product_id: string;
            name: string;
            available: number;
            threshold: number;
        }[];
        expiring: {
            set_id: string;
            form_no: number;
            expires_at: string;
            variant_id: string;
            name: string;
            available: number;
            sold: number;
        }[];
    }>;
    /** POST /premium/units/:id/claim — แจ้งเคลม: หน่วยเดิมรอตรวจ + เปิดเรื่องให้แอดมินเปลี่ยน (DB premium_claim_unit) */
    claim(actor: Actor | null, unitId: string, input: unknown, ip: string): Promise<{
        ticket_no: string;
        replaced: boolean;
        order_id: string;
    }>;
    /** GET /premium/orders/:id/delivery — ข้อมูลรับสินค้าทั้งออเดอร์ (เจ้าของ หรือแอดมิน orders.manage) */
    delivery(actor: Actor | null, orderId: string): Promise<{
        order_id: string;
        order_no: string;
        status: string;
        paid_at: string | null;
        items: {
            order_item_id: string;
            product_name: string;
            variant_name: string;
            quantity: number;
            unit_price_satang: number;
            buyer_inputs: {
                label: string;
                value: string;
            }[];
            claim_until: string | null;
            rules: {
                title: string;
                body: string;
                phase: string;
                version: number;
            }[];
            claims: {
                status: string;
                reason: string;
                admin_note: string | null;
                created_at: string;
                decided_at: string | null;
                old_slot: number | null;
                new_slot: number | null;
            }[];
            can_claim: boolean;
            units: {
                unit_id: string;
                no: number;
                slot: number | null;
                under_review: boolean;
                replacement: boolean;
                account_expires_at: string | null;
                fields: {
                    key: string;
                    kind: string;
                    label: string;
                    value: string;
                    secret: boolean;
                }[];
            }[];
        }[];
    }>;
};
/** รายชื่อชนิดช่อง (หน้าเว็บใช้สร้างตัวเลือก) */
export declare const premiumKinds: () => ({
    label: 'อีเมล';
    secret: false;
    buyer: true;
    kind: string;
} | {
    label: 'รหัสผ่าน';
    secret: true;
    buyer: false;
    kind: string;
} | {
    label: 'จอ/ที่';
    secret: false;
    buyer: false;
    kind: string;
} | {
    label: 'PIN';
    secret: true;
    buyer: false;
    kind: string;
} | {
    label: 'วันและเวลาหมดอายุ';
    secret: false;
    buyer: false;
    kind: string;
} | {
    label: 'ลิงก์เชิญ';
    secret: true;
    buyer: false;
    kind: string;
} | {
    label: 'วันหมดอายุลิงก์';
    secret: false;
    buyer: false;
    kind: string;
} | {
    label: 'โค้ดเปิดใช้งาน';
    secret: true;
    buyer: false;
    kind: string;
} | {
    label: 'หมายเหตุสำหรับลูกค้า';
    secret: false;
    buyer: true;
    kind: string;
} | {
    label: 'ข้อความ';
    secret: false;
    buyer: true;
    kind: string;
})[];
export {};
