import { type Actor } from '../../common/guards/actor.guard';
import { z } from 'zod';
import { type TaxItemCode } from './tax-items';
export type TaxRequestStatus = 'pending' | 'needs_changes' | 'approved' | 'generating' | 'emailed' | 'rejected' | 'cancelled' | 'voided';
export interface TaxRequestRow {
    id: string;
    /** ใบเสร็จที่ขอ · source_id = id รายการเติมเงิน/คำสั่งซื้อ (ค่าที่ฟอร์มส่งเป็น topup_id) */
    receipt: {
        source: string;
        source_id: string;
        receipt_no: string;
    };
    amount_satang: number;
    buyer_type: 'person' | 'company';
    buyer_name: string;
    buyer_tax_id: string | null;
    branch_type: 'head' | 'branch';
    branch_no: string | null;
    buyer_address: string;
    email: string;
    phone: string | null;
    note: string | null;
    suggested_item: TaxItemCode;
    item: TaxItemCode | null;
    status: TaxRequestStatus;
    admin_note: string | null;
    invoice_id: string | null;
    reviewed_at: string | null;
    created_at: string;
    updated_at: string;
}
export declare const taxReview: z.ZodObject<{
    decision: z.ZodEnum<{
        approve: "approve";
        changes: "changes";
        reject: "reject";
    }>;
    item: z.ZodOptional<z.ZodEnum<{
        digital_services: "digital_services";
        digital_subscription: "digital_subscription";
        entertainment: "entertainment";
        game_topup: "game_topup";
        gift_card: "gift_card";
        software_subscription: "software_subscription";
    }>>;
    note: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
}, z.core.$strip>;
/** ยกเลิกใบกำกับที่ออกแล้ว: ต้องมีเหตุผล (เก็บในใบ + ลูกค้าเห็นในหน้าคำขอ) */
export declare const taxVoid: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
/** ใบกำกับเต็มรูป 1 แถวในหน้าหลังบ้าน */
export interface IssuedInvoice {
    id: string;
    invoice_no: string;
    issued_at: string;
    buyer_type: 'person' | 'company' | null;
    buyer_name: string;
    buyer_tax_id: string | null;
    buyer_branch: string;
    subtotal_satang: number;
    vat_satang: number;
    total_satang: number;
    reference: string | null;
    voided_at: string | null;
    void_reason: string | null;
    user: {
        id: string;
        customer_code: string;
        display_name: string | null;
    } | null;
}
export declare const taxService: {
    /** ใบเสร็จที่ขอใบกำกับเต็มรูปได้ (ยังอยู่ในระยะเวลาขอ) + สถานะคำขอล่าสุด · auto = ออกให้ทันที */
    eligible(actor: Actor | null): Promise<{
        allowed: boolean;
        enabled: boolean;
        vat_rate: number;
        min_topup_satang: number;
        request_days: number;
        same_month_only: boolean;
        topups: {
            id: string;
            label: string;
            receipt_no: string;
            amount_satang: number;
            created_at: string;
            auto: boolean;
            /** มีค่า = ขอใบแทนใบที่ร้านยกเลิก */
            replaces: string | null;
            request_status: string | null;
        }[];
    }>;
    /** ส่งคำขอ: ตรวจสิทธิ์รายการเติมเงิน + กันขอซ้ำ (ดัชนี tax_requests_topup_once) */
    create(actor: Actor | null, input: unknown): Promise<TaxRequestRow>;
    /** คำขอของฉัน (ใหม่สุดก่อน) + เลขที่ใบกำกับเมื่อออกแล้ว */
    mine(actor: Actor | null): Promise<{
        id: string;
        /** ใบเสร็จที่ขอ · source_id = id รายการเติมเงิน/คำสั่งซื้อ (ค่าที่ฟอร์มส่งเป็น topup_id) */
        receipt: {
            source: string;
            source_id: string;
            receipt_no: string;
        };
        amount_satang: number;
        buyer_type: 'person' | 'company';
        buyer_name: string;
        buyer_tax_id: string | null;
        branch_type: 'head' | 'branch';
        branch_no: string | null;
        buyer_address: string;
        email: string;
        phone: string | null;
        note: string | null;
        suggested_item: TaxItemCode;
        item: TaxItemCode | null;
        status: TaxRequestStatus;
        admin_note: string | null;
        invoice_id: string | null;
        reviewed_at: string | null;
        created_at: string;
        updated_at: string;
        invoice_no: string | null;
    }[]>;
    /** แก้ข้อมูลตามที่แอดมินขอ (needs_changes) หรือก่อนตรวจ (pending) → กลับเป็นรอตรวจสอบ */
    update(actor: Actor | null, id: string, input: unknown): Promise<TaxRequestRow>;
    /** ยกเลิกเอง (ก่อนอนุมัติเท่านั้น) → ขอใหม่จากรายการเดิมได้ */
    cancel(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /** เอกสารใบกำกับ (ใช้หน้าแสดง/พิมพ์ PDF) — เจ้าของหรือทีมงานที่มีสิทธิ์การเงินเท่านั้น */
    invoice(actor: Actor | null, id: string): Promise<{
        id: string;
        invoice_no: string;
        order_id: string | null;
        topup_id?: string | null;
        request_id?: string | null;
        receipt_id?: string | null;
        reference?: string | null;
        buyer_type?: 'person' | 'company' | null;
        buyer_phone?: string | null;
        buyer_name: string;
        buyer_tax_id: string | null;
        buyer_branch: string;
        buyer_address: string;
        email: string;
        seller: {
            seller_name: string;
            seller_tax_id: string;
            seller_branch: string;
            seller_address: string;
            seller_phone?: string;
            seller_email?: string;
            vat_rate?: number;
        };
        lines: {
            name: string;
            quantity: number;
            unit_price_satang: number;
        }[];
        subtotal_satang: number;
        vat_rate: number;
        vat_satang: number;
        total_satang: number;
        issued_at: string;
        emailed_at: string | null;
        user_id?: string;
        verify: {
            url: string;
            qr: string;
        };
    }>;
    /** ลิงก์ดาวน์โหลด PDF ต้นฉบับ (signed URL อายุ 5 นาที) — เจ้าของหรือทีมงานสิทธิ์การเงิน · ใบที่ยกเลิกแล้ว = ไม่พบ */
    pdf(actor: Actor | null, id: string): Promise<{
        url: string;
        filename: string;
        expires_in: number;
    }>;
    /** ส่งใบกำกับ PDF ไปยังอีเมลที่ลูกค้าระบุไว้เมื่อยื่นคำขอ */
    sendEmail(actor: Actor | null, id: string): Promise<{
        ok: boolean;
        email: string;
    }>;
    profiles(actor: Actor | null): Promise<({
        buyer_type: "company" | "person";
        buyer_name: string;
        buyer_tax_id: string | null;
        branch_type: "branch" | "head";
        branch_no: string | null;
        buyer_address: string;
        email: string;
        phone: string | null;
    } & {
        id: string;
        updated_at: string;
    })[]>;
    /** บันทึกข้อมูลภาษี: เลขผู้เสียภาษี + สาขาเดิม = อัปเดตชุดเดิม (ไม่ซ้ำ) · สูงสุด 10 ชุด */
    saveProfile(actor: Actor | null, input: unknown): Promise<null>;
    /** แก้ชุดที่บันทึกไว้ (หน้าข้อมูลส่วนตัว) · ใบที่ออกแล้วเก็บข้อมูลผู้ซื้อแยกในใบ จึงไม่เปลี่ยนตาม */
    updateProfile(actor: Actor | null, id: string, input: unknown): Promise<null>;
    deleteProfile(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /** ใบเต็มรูปที่ออกแล้วทุกใบ รวมที่ยกเลิก: ใคร เลขภาษีอะไร ได้ใบไหน (หน้า /admin/tax?tab=invoices) */
    issued(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: IssuedInvoice[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    /** ยอดสรุปรายเดือน แยกบริษัท/บุคคล/ใบอย่างย่อ/ใบเสร็จที่ยังไม่มีใบกำกับ/ใบที่ยกเลิก (ไม่ส่งเดือน = เดือนนี้) */
    summary(actor: Actor | null, params: Record<string, unknown>): Promise<{
        month: string;
        company: {
            count: number;
            subtotal_satang: number;
            vat_satang: number;
            total_satang: number;
        };
        person: {
            count: number;
            subtotal_satang: number;
            vat_satang: number;
            total_satang: number;
        };
        abbreviated: {
            count: number;
            subtotal_satang: number;
            vat_satang: number;
            total_satang: number;
        };
        receipt: {
            count: number;
            subtotal_satang: number;
            vat_satang: number;
            total_satang: number;
        };
        voided: {
            count: number;
            subtotal_satang: number;
            vat_satang: number;
            total_satang: number;
        };
    }>;
    /** ทีมงานค้นใบเสร็จก่อนออกใบกำกับให้ลูกค้า: ของใคร ยอดเท่าไร ออกใบไปแล้วหรือยัง */
    receiptForStaff(actor: Actor | null, receiptNo: unknown): Promise<{
        receipt_no: string;
        source_id: string;
        amount_satang: number;
        issued_at: string;
        customer: {
            customer_code: string;
            display_name: string | null;
            email: string | null;
        };
        /** เลขที่ใบเต็มรูปที่ใช้งานอยู่ (มีค่า = ออกซ้ำไม่ได้) */
        invoice_no: string | null;
        /** เลขที่ใบเดิมที่ยกเลิก (มีค่า = เป็นการออกใบแทน) */
        replaces: string | null;
    }>;
    /**
     * ทีมงานออกใบเต็มรูปให้ลูกค้าที่ติดต่อร้าน (ลูกค้าปลีกไม่มีฟอร์มบนเว็บ) ได้ทุกยอด ทุกเดือน และออกใบแทนได้
     *   บันทึกเป็นคำขอแล้วอนุมัติทันที จึงได้เลขที่ PDF อีเมล และประวัติแบบเดียวกับคำขอปกติ
     */
    issueForCustomer(actor: Actor | null, input: unknown): Promise<{
        status: string;
        invoice_id: string;
    } | {
        status: string;
        invoice_id: null;
    }>;
    /** ทีมงานเปิดให้ขอใบกำกับย้อนหลังเป็นรายใบ (ลูกค้าติดต่อร้านหลังพ้นเดือน) */
    allowLate(actor: Actor | null, input: unknown): Promise<{
        receipt_no: string;
    }>;
    /** ไฟล์ CSV ของรายการเดียวกัน (ทุกหน้า) ← /admin/export/tax-invoices */
    exportIssued(actor: Actor | null, params: Record<string, unknown>): Promise<string>;
    /** คิวคำขอตามสถานะ + ชื่อรายการทั้ง 6 แบบให้เลือกตอนอนุมัติ · q = ค้นชื่อ/เลขผู้เสียภาษี */
    queue(actor: Actor | null, status: string, q?: string, type?: string): Promise<{
        items: {
            id: string;
            /** ใบเสร็จที่ขอ · source_id = id รายการเติมเงิน/คำสั่งซื้อ (ค่าที่ฟอร์มส่งเป็น topup_id) */
            receipt: {
                source: string;
                source_id: string;
                receipt_no: string;
            };
            amount_satang: number;
            buyer_type: 'person' | 'company';
            buyer_name: string;
            buyer_tax_id: string | null;
            branch_type: 'head' | 'branch';
            branch_no: string | null;
            buyer_address: string;
            email: string;
            phone: string | null;
            note: string | null;
            suggested_item: TaxItemCode;
            item: TaxItemCode | null;
            status: TaxRequestStatus;
            admin_note: string | null;
            invoice_id: string | null;
            reviewed_at: string | null;
            created_at: string;
            updated_at: string;
            /** ทำไมต้องให้ทีมงานตรวจ */
            review_reason: string | null;
            user: {
                id: string;
                customer_code: string;
                display_name: string | null;
                email: string | null;
            };
            replaces: {
                readonly invoice_no: string;
                readonly buyer_name: string;
            } | null;
        }[];
        item_names: readonly [{
            readonly code: 'entertainment';
            readonly th: 'แอปดูหนัง ฟังเพลง';
            readonly label: 'บริการความบันเทิงดิจิทัล (Digital Entertainment Services)';
        }, {
            readonly code: 'digital_subscription';
            readonly th: 'แอปพรีเมียมทั่วไป';
            readonly label: 'บริการสมาชิกแอปพลิเคชัน (Digital Subscription Services)';
        }, {
            readonly code: 'game_topup';
            readonly th: 'เติมเกม';
            readonly label: 'บริการเติมเกมออนไลน์ (Online Game Top-up Services)';
        }, {
            readonly code: 'software_subscription';
            readonly th: 'โปรแกรมทำงาน';
            readonly label: 'บริการใช้งานซอฟต์แวร์ (Software Subscription Services)';
        }, {
            readonly code: 'gift_card';
            readonly th: 'บัตรของขวัญ';
            readonly label: 'บัตรของขวัญดิจิทัล (Digital Gift Card)';
        }, {
            readonly code: 'digital_services';
            readonly th: 'บริการดิจิทัลอื่น ๆ';
            readonly label: 'บริการดิจิทัล (Digital Services)';
        }];
    }>;
    /** อนุมัติ (ออกเลขที่ + ส่งอีเมล) / ขอแก้ไข / ปฏิเสธ */
    review(actor: Actor | null, id: string, input: unknown): Promise<{
        status: string;
        invoice_id: string;
    } | {
        status: string;
        invoice_id: null;
    }>;
    /**
     * ยกเลิกใบกำกับที่ออกแล้ว (ปุ่ม "ยกเลิกใบกำกับ" ที่ /admin/tax)
     *   ใบเดิมไม่ลบ: เก็บเลขที่ + ผู้ยกเลิก + เหตุผล (DB void_tax_invoice) · ลูกค้าดูใบเดิมไม่ได้แล้ว
     *   คำขอ → voided · ลูกค้าส่งข้อมูลที่ถูกต้องจากใบเสร็จเดิม ทีมงานตรวจแล้วออกใบแทน
     *   ใบแทน: เลขที่ใหม่ วันที่ตรงใบเดิม + หมายเหตุเลขที่ใบเดิม (trigger tax_invoices_reissue)
     */
    void(actor: Actor | null, id: string, input: unknown): Promise<{
        status: 'voided';
        invoice_no: string;
        emailed: boolean;
    }>;
    /** ส่งอีเมลใบกำกับซ้ำพร้อมแนบ PDF (เช่น ตอนอนุมัติยังไม่ได้ตั้งค่าอีเมล / ลองอัตโนมัติครบ 3 ครั้งแล้ว) → นับครั้งใหม่ */
    resend(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
};
