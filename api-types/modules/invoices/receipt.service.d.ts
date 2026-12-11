import { type Actor } from '../../common/guards/actor.guard';
import { z } from 'zod';
export declare const RECEIPT_PDF_BUCKET = "receipts";
declare const receiptSource: z.ZodEnum<{
    gateway: "gateway";
    order: "order";
    topup: "topup";
}>;
type ReceiptSource = z.infer<typeof receiptSource>;
type ReceiptRow = {
    id: string;
    source: ReceiptSource;
    receipt_no: string;
    amount_satang: number;
    created_at: string;
    email: string;
    label: string;
};
export declare const receiptService: {
    mine(actor: Actor | null): Promise<ReceiptRow[]>;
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
export {};
