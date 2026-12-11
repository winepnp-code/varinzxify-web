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
};
export declare function buildReceiptPdf(receipt: ReceiptPdfInput): Promise<Uint8Array>;
