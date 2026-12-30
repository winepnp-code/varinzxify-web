import { type Actor } from '../../common/guards/actor.guard';
export declare const RECEIPT_PDF_BUCKET = "receipts";
/** เก็บตกใบที่ยังไม่ได้ออก (ปกติ trigger ออกให้ตอนเงินเข้าแล้ว) · พลาดไม่ขวางการเปิดหน้า */
export declare function ensureReceipts(userId: string): Promise<void>;
/** ใบกำกับเต็มรูปที่ออกแทนใบเสร็จแล้ว (receipt_id → ใบกำกับ) */
export declare function replacedBy(receiptIds: string[]): Promise<Map<string, {
    id: string;
    invoice_no: string;
}>>;
export declare const receiptService: {
    /** ใบเสร็จของฉัน (ใหม่สุดก่อน 100 ใบ) · จ่ายด้วยยอดเงินในกระเป๋าไม่มีใบซ้ำ เพราะออกตอนเติมเงินแล้ว */
    mine(actor: Actor | null): Promise<{
        id: string;
        source: "gateway" | "order" | "topup";
        receipt_no: string;
        kind: "abbreviated" | "receipt";
        amount_satang: number;
        created_at: string;
        email: string;
        label: string;
        replaced_by: {
            id: string;
            invoice_no: string;
        } | null;
        /** ทีมงานเปิดให้ขอใบกำกับย้อนหลัง */
        late_request: boolean;
    }[]>;
    /** ใบเสร็จ 1 ใบ (หน้า /account/receipts/[source]/[id]) */
    detail(actor: Actor | null, source: string, id: string): Promise<{
        id: string;
        receipt_no: string;
        source: "gateway" | "order" | "topup";
        source_id: string;
        kind: "abbreviated" | "receipt";
        label: string;
        email: string;
        buyer_name: string;
        seller: import("./document-pdf").DocumentSeller | {
            seller_name: string;
            seller_tax_id: string;
            seller_branch: string;
            seller_address: string;
            seller_phone: string;
            seller_email: string;
        };
        lines: {
            name: string;
            quantity: number;
            amount_satang: number;
        }[];
        amount_satang: number;
        vat_rate: number | null;
        vat_satang: number | null;
        issued_at: string;
        /** มีค่า = ใบนี้ถูกยกเลิกเพราะออกใบกำกับภาษีเต็มรูปแทนแล้ว */
        replaced_by: {
            id: string;
            invoice_no: string;
        } | null;
        verify: {
            url: string;
            qr: string;
        };
    }>;
    pdf(actor: Actor | null, source: string, id: string): Promise<{
        url: string;
        filename: string;
        expires_in: number;
    }>;
    email(actor: Actor | null, source: string, id: string): Promise<{
        ok: boolean;
        email: string;
    }>;
};
