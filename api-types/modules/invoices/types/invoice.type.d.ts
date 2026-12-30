export interface TaxInvoice {
    id: string;
    invoice_no: string;
    /** ใบเก่าแบบต่อคำสั่งซื้อ (ปิดขอใหม่แล้ว) · ใบใหม่จากการเติมเงินเป็น null */
    order_id: string | null;
    /** ใบจากการเติมเงิน (wallet_topups) ← คำขอ tax_requests */
    topup_id?: string | null;
    request_id?: string | null;
    /** ใบเสร็จที่ใบนี้ออกแทน (ตาราง receipts) */
    receipt_id?: string | null;
    /** ข้อความอ้างอิงใบเดิม เช่น "ออกแทนใบเสร็จรับเงินเลขที่ …" */
    reference?: string | null;
    buyer_type?: 'person' | 'company' | null;
    buyer_phone?: string | null;
    buyer_name: string;
    /** บุคคลธรรมดาไม่แจ้งก็ได้ = null */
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
}
