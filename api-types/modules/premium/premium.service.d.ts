import { type Actor } from '../../common/guards/actor.guard';
type Variant = {
    id: string;
    name: string;
    product_id: string;
    form_template_id: string | null;
    rule_set_ids: string[];
    expiry_mode: 'none' | 'fixed' | 'from_paid';
    claim_days: number | null;
    claim_replacement_limit: number | null;
    duration_days: number | null;
    delivery_mode: string;
    sale_type: string;
    lead_days_min: number | null;
    lead_days_max: number | null;
    renewable: boolean;
    reseller_price_satang: number | null;
    reseller_quota: number | null;
    reseller_quota_period: 'day' | 'month';
    provider_connector_id: string | null;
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
/**
 * ส่งรายการที่จ่ายแล้วแต่รอของ (DB premium_fulfil_waiting) — เรียกหลังเพิ่มสต๊อก, cron 'premium-fulfil' และปุ่ม "ส่งตอนนี้"
 * ล้มเหลว = แค่ log (ไม่ทำให้การบันทึกสต๊อกล้ม) · ลูกค้าได้แจ้งเตือนในเว็บจาก DB
 */
export declare function fulfilWaiting(variantId?: string | null, itemId?: string | null): Promise<number>;
/**
 * ตรวจช่องที่ลูกค้ากรอกก่อนซื้อ + สร้างสำเนากฎ/รูปแบบแสดงผล ณ ตอนซื้อ (ร้านแก้ภายหลังไม่กระทบออเดอร์นี้)
 * ใช้โดย: buy (ยอดเงิน) และ buyDirect (QR/บัตร)
 */
export declare function prepareBuy(data: {
    variant_id: string;
    inputs: Record<string, string>;
}): Promise<{
    inputs: {
        key: string;
        label: string;
        value: string;
    }[];
    snapshot: {
        claim_replacement_limit: number | null;
        invite_accept_hours: number | null;
        rules: {
            id: string;
            title: string;
            body: string;
            phase: "after" | "before" | "both";
            version: number;
        }[];
        display: {
            key: string;
            kind: "code" | "email" | "expires_at" | "invite_link" | "link_expires_at" | "note" | "password" | "pin" | "slot" | "text";
            label: string;
            secret: boolean;
        }[];
    };
}>;
/**
 * ผลจากฟังก์ชันสร้างออเดอร์ในฐานข้อมูล → { order_id, existing }
 *   out_of_stock:<เหลือ> = 409 พร้อมจำนวนที่เหลือ · reseller_quota:<เหลือ> = 409 โควตาตัวแทน
 *   คำขอซ้ำพร้อมกันด้วย key เดิมชน unique → คืนออเดอร์ที่สำเร็จแล้ว
 */
export declare function placedOrRetry(userId: string, idempotencyKey: string, res: unknown, error: {
    message: string;
    code?: string;
} | null): Promise<{
    order_id: string;
    existing: boolean;
}>;
export declare function ownOrder(userId: string, orderId: string): Promise<{
    id: string;
    order_no: string;
    status: string;
    amount_satang: number;
    user_id: string;
    reserved_until: string | null;
}>;
/** ทำงานคิวของออเดอร์นี้ทันที: อีเมล/แจ้งเตือน (ref = ออเดอร์) + ขอสิทธิ์จากผู้ให้บริการ (ref = รายการ) */
export declare function runOrderJobs(orderId: string): Promise<void>;
type PaymentNext = {
    type: 'qr';
    qr_url: string;
    expires_at: string | null;
} | {
    type: 'redirect';
    url: string;
} | {
    type: 'paid';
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
        form_template_id: string | null;
        duration_days: number | null;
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
            body: any;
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
    ruleUsage(actor: Actor | null, id: string): Promise<string[]>;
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
        fulfilled?: undefined;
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
        fulfilled: number;
    }>;
    /** รอบรับเข้าของแพ็กเกจ (ใช้กรอง + คัดลอกรอบรับเข้า) */
    receipts(actor: Actor | null, variantId: string): Promise<{
        id: string;
        forms: {
            slots: number[];
            note: string | undefined;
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
        sold: number;
    }>;
    /**
     * แก้ข้อมูลชุด: มีผลกับทุกจอของบัญชี (ยังไม่ขาย: ร่าง ↔ พร้อมขายตามความครบ · ซ่อนไว้คงซ่อน)
     *   จอที่ขายแล้ว = เปลี่ยนแค่ข้อมูล ลูกค้าเห็นค่าใหม่ในประวัติการสั่งซื้อทันที (delivery ถอดรหัสสดทุกครั้ง)
     */
    updateSet(actor: Actor | null, setId: string, input: unknown): Promise<{
        changed: number;
        sold: number;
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
    /**
     * GET /premium/products/:id — ข้อมูลก่อนซื้อของแพ็กเกจพรีเมียม (ช่องที่ลูกค้ากรอก + กฎก่อนซื้อ + จำนวนพร้อมขาย)
     *   available = null → แพ็กเกจผูกผู้ให้บริการ (ไม่ใช้สต๊อกร้าน ไม่จำกัดจำนวน)
     *   direct    = ช่องทางจ่ายตรงที่เปิด (ค่าตั้ง premium + ต้องตั้ง Omise ที่ API)
     */
    productInfo(productId: string): Promise<{
        variant_id: string;
        product_id: string;
        available: number | null;
        sale_type: 'instant' | 'preorder';
        lead_days_min: number | null;
        lead_days_max: number | null;
        waiting: number;
        expiry_mode: "fixed" | "from_paid" | "none";
        duration_days: number | null;
        claim_days: number | null;
        renewable: boolean;
        direct: {
            promptpay: boolean;
            card: boolean;
        };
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
    /**
     * GET /premium/products/:id/me — ราคาของผู้ซื้อคนนี้ (ตัวแทน = ราคาตัวแทน · ลูกค้า = ราคาปลีก − VIP) + โควตาที่เหลือ
     *   ใช้แสดงราคาในปุ่มซื้อ (premium-buy.tsx) · ราคาจริงคิดใหม่ในฐานข้อมูลตอนซื้อเสมอ
     */
    myPrices(actor: Actor | null, productId: string): Promise<{
        variant_id: string;
        tier: 'retail' | 'reseller';
        unit_price_satang: number;
        vip_percent: number;
        final_unit_satang: number;
        quota_left: number | null;
    }[]>;
    /**
     * GET /premium/reseller-prices?ids=a,b — ราคาตัวแทนต่ำสุดของแต่ละสินค้า (โชว์บนการ์ดสินค้า ← client lib/agent-prices.ts)
     *   เฉพาะตัวแทนและเจ้าของร้าน (paysWholesale) · คนอื่นได้ {} ราคาตัวแทนไม่หลุดสู่สาธารณะ · ราคาจริงคิดใหม่ตอนซื้อ (premium_price_for)
     */
    resellerFromPrices(actor: Actor | null, rawIds: unknown): Promise<Record<string, number>>;
    /** POST /premium/buy — ซื้อทันที (ทุกขั้นในฐานข้อมูล buy_now ธุรกรรมเดียว) */
    buy(actor: Actor | null, input: unknown, ip: string): Promise<{
        order_id: string;
        order_no: string;
        status: string;
        amount_satang: number;
        existing: boolean;
        queue_position: number | null;
    }>;
    /**
     * สแกนจ่าย (modules/scan-pay): สร้างคำสั่งซื้อรอจ่าย ล็อกราคา และกันของไว้ตามเวลาใน scan-pay/scan-time.ts (DB premium_hold) → id คำสั่งซื้อ
     *   เงินเข้า = จ่ายด้วย paymentService.start เหมือนตะกร้า · ไม่จ่าย = release_order_stock คืนของ
     *   คำขอเดิม (idempotency_key) ได้คำสั่งซื้อเดิม · กันค้างได้รวม 5 ชิ้นต่อคน
     */
    hold(actor: Actor | null, input: unknown): Promise<string>;
    /** จ่ายคำสั่งซื้อที่กันไว้แล้ว → ทำงานในคิวทันที (เช่น ขอสิทธิ์จากผู้ให้บริการ) ไม่ต้องรองานตั้งเวลา */
    afterHoldPaid: (orderId: string) => Promise<void>;
    /**
     * POST /premium/buy-direct — จ่ายตรง QR พร้อมเพย์ / บัตร (Omise) ไม่ใช้ยอดเงิน
     *   DB premium_place_direct สร้างออเดอร์รอจ่าย (ไม่จอง ไม่ตัดสต๊อก) → สร้างชาร์จ Omise
     *   เงินเข้า (webhook omise → mark_order_paid) = ตัดสต๊อกตอนนั้น · ของไม่พอ = "จ่ายแล้วแต่ของไม่พอ" ในงานค้าง
     */
    buyDirect(actor: Actor | null, input: unknown, ip: string): Promise<{
        order_id: string;
        order_no: string;
        status: string;
        next: PaymentNext;
    }>;
    /**
     * POST /premium/units/:id/renew — ต่ออายุจอเดิมด้วยยอดเงิน (DB premium_renew_unit ธุรกรรมเดียว)
     *   ต่อได้เมื่อชุด (บัญชี) ยังใช้ได้ถึงวันใหม่ ไม่งั้นตอบ renew_set_ends → หน้าเว็บเสนอ "ซื้อซ้ำ"
     */
    renew(actor: Actor | null, unitId: string, input: unknown, ip: string): Promise<{
        order_id: string;
        order_no: string;
        amount_satang: number;
        existing: boolean;
        account_expires_at: string | null;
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
     * POST /admin/premium/items/:id/fulfil — ส่งรายการที่จ่ายแล้วแต่รอของ/รอผู้ให้บริการ "ตอนนี้"
     *   paid_no_stock = หยิบจากสต๊อก (DB premium_fulfil_waiting) · provider_pending = ขอสิทธิ์จากผู้ให้บริการใหม่
     */
    fulfilItem(actor: Actor | null, itemId: string): Promise<{
        delivered: boolean;
    }>;
    /** POST /admin/premium/items/:id/refund — คืนเงินเป็นยอดเงินให้รายการที่ส่งไม่ได้ (DB premium_refund_item) */
    refundItem(actor: Actor | null, itemId: string, input: unknown): Promise<{
        refunded_satang: number;
    }>;
    /**
     * GET /admin/premium/worklist — หน้ารวมงานค้าง 5 หมวด (คำนวณสดทุกครั้ง จัดการเสร็จแล้วหายเอง)
     *   problems = ส่งแจ้งเตือนไม่สำเร็จ / ลองใหม่อยู่ · claims = เคลมรอตรวจ + จอเดิมรอตรวจ
     *   short = ขายบัญชีที่วันเหลือไม่ครบ รอเจ้าของจัดการ · low_stock = จอว่าง ≤ เกณฑ์ · expiring = ชุดหมดอายุใน 7 วัน
     */
    worklist(actor: Actor | null): Promise<{
        problems: {
            id: string;
            kind: string;
            order_id: string | null;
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
        waiting: {
            item_id: string;
            order_id: string;
            order_no: string;
            paid_at: string | null;
            payment_method: string;
            reason: "paid_no_stock" | "provider_pending";
            name: string;
            variant_id: string;
            quantity: number;
            can_refund: boolean;
            error: string | null;
        }[];
        short: {
            id: string;
            order_id: string | null;
            order_no: string;
            name: string;
            variant_id: string;
            set_id: string;
            form_no: number;
            slot: number | null;
            ref: string;
            sold_at: string;
            sold_days: number | null;
            account_ends_at: string;
            need_until: string;
            /** วันเหลือของบัญชีตอนนี้ (ปัดลง) · urgent = บัญชีหมดอายุแล้ว ลูกค้าใช้ไม่ได้ */
            days_left: number;
            urgent: boolean;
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
    /** POST /admin/premium/short-sales/:id/done — เจ้าของจัดการบัญชีที่วันเหลือไม่ครบให้ลูกค้าแล้ว → หายจากงานค้าง */
    resolveShortSale(actor: Actor | null, id: string): Promise<{
        ok: boolean;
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
            waiting: "paid_no_stock" | "provider_pending" | "refunded" | null;
            queue_position: number | null;
            renewal: {
                slot: number | null;
                until: string | null;
            } | null;
            buy_again_href: string | null;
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
                claim_limit_reached: boolean;
                invite_accept_by: string | null;
                account_expires_at: string | null;
                renew: {
                    status: "ok" | "set_ends";
                    until: string;
                    price_satang: number;
                } | null;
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
