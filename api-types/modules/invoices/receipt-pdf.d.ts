import { type DocumentBrand, type DocumentSeller } from './document-pdf';
export type ReceiptPdfInput = {
    receipt_no: string;
    issued_at: string;
    buyer_name: string;
    buyer_email: string;
    seller: DocumentSeller;
    lines: {
        name: string;
        quantity: number;
        amount_satang: number;
    }[];
    total_satang: number;
    /** abbreviated = ใบเสร็จรับเงิน/ใบกำกับภาษีอย่างย่อ (ม.86/6) · ไม่ใส่ = ใบเสร็จธรรมดา */
    kind?: 'receipt' | 'abbreviated';
    vat_rate?: number | null;
    vat_satang?: number | null;
    verify_url?: string;
    brand?: DocumentBrand;
};
/** PDF ใบเสร็จรับเงิน (แม่แบบ document-pdf.ts) ← receipt.service.ts */
export declare function buildReceiptPdf(r: ReceiptPdfInput): Promise<Uint8Array>;
