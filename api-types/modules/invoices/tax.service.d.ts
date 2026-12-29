import { type Actor } from '../../common/guards/actor.guard';
import { z } from 'zod';
import { type TaxItemCode } from './tax-items';
export type TaxRequestStatus = 'pending' | 'needs_changes' | 'approved' | 'generating' | 'emailed' | 'rejected' | 'cancelled' | 'voided';
export interface TaxRequestRow {
    id: string;
    /** ใบเสร็จที่ขอ · source_id = id รายการเติมเงิน/คำสั่งซื้อ (ค่าที่ฟอร์มส่งเป็น topup_id) */
    receipt: {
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
export declare const taxService: {
    /** ใบเสร็จที่ขอใบกำกับเต็มรูปได้ (ยังอยู่ในระยะเวลาขอ) + สถานะคำขอล่าสุด · auto = ออกให้ทันที */
    eligible(actor: Actor | null): Promise<{
        enabled: boolean;
        vat_rate: number;
        min_topup_satang: number;
        request_days: number;
        topups: {
            id: string;
            label: string;
            receipt_no: string;
            amount_satang: number;
            created_at: string;
            auto: boolean;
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
    invoice(actor: Actor | null, id: string): Promise<import(".").TaxInvoice & {
        user_id?: string;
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
    deleteProfile(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /** คิวคำขอตามสถานะ + ชื่อรายการทั้ง 6 แบบให้เลือกตอนอนุมัติ */
    queue(actor: Actor | null, status: string): Promise<{
        items: (TaxRequestRow & {
            user: {
                id: string;
                customer_code: string;
                display_name: string | null;
                email: string | null;
            };
        })[];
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
     * ยกเลิกใบกำกับที่ออกแล้ว (ปุ่ม "ยกเลิกใบกำกับ" ที่ /admin/tax-requests)
     *   ใบเดิมไม่ลบ: เก็บเลขที่ + ผู้ยกเลิก + เหตุผล (DB void_tax_invoice) · ลูกค้าดูใบเดิมไม่ได้แล้ว
     *   คำขอ → voided · ลูกค้าขอใบใหม่จากรายการเติมเงินเดิมได้ (ได้เลขที่ใหม่)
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
