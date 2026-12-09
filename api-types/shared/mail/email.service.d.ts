export declare function sendOrderReceipt(input: {
    to: string;
    orderNo: string;
    orderId: string;
    amountSatang: number;
    items: {
        name: string;
        quantity: number;
    }[];
}): Promise<void>;
/** ใบกำกับภาษีเต็มรูปแบบ (HTML ในอีเมล) — ตรวจรูปแบบกับผู้ทำบัญชีก่อนใช้งานจริง */
export declare function sendTaxInvoiceEmail(inv: {
    id: string;
    invoice_no: string;
    buyer_name: string;
    buyer_tax_id: string;
    buyer_branch: string;
    buyer_address: string;
    email: string;
    seller: {
        seller_name: string;
        seller_tax_id: string;
        seller_branch: string;
        seller_address: string;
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
}): Promise<boolean>;
