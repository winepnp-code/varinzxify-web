export type ReceiptPdfInput = {
    receipt_no: string;
    issued_at: string;
    buyer_name: string;
    buyer_email: string;
    seller: {
        seller_name: string;
        seller_tax_id: string;
        seller_branch: string;
        seller_address: string;
    };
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
};
export declare function buildReceiptPdf(receipt: ReceiptPdfInput): Promise<Uint8Array>;
