import { type Actor } from '../../common/guards/actor.guard';
export declare const invoiceService: {
    /** ลูกค้าขอใบกำกับภาษีเองจากคำสั่งซื้อที่ชำระแล้ว (รวมโอน+สลิปที่อนุมัติ) → ออกเลขที่ → ส่งอีเมลทันที */
    request(actor: Actor | null, input: unknown): Promise<{
        id: string;
        invoice_no: string;
        email: string;
    }>;
    resend(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    listMine: (actor: Actor | null) => Promise<import(".").TaxInvoice[]>;
};
