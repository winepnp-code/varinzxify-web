import { z } from 'zod';
/**
 * Request schemas shared by the web forms (client-side validation) and the API (server-side validation).
 * Pure Zod only: no database, no secrets. The API always re-validates; the browser copy is just for UX.
 */
export declare const checkoutInput: z.ZodObject<{
    email: z.ZodEmail;
    payment_method: z.ZodEnum<{
        bank_transfer: "bank_transfer";
        promptpay: "promptpay";
        truemoney: "truemoney";
        wallet: "wallet";
    }>;
    coupon_code: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    idempotency_key: z.ZodUUID;
    accept_terms: z.ZodLiteral<true>;
}, z.core.$strip>;
export declare const orderLookup: z.ZodObject<{
    order_no: z.ZodString;
    email: z.ZodEmail;
}, z.core.$strip>;
export declare const ticketInput: z.ZodObject<{
    type: z.ZodEnum<{
        support: "support";
        warranty: "warranty";
    }>;
    order_id: z.ZodOptional<z.ZodUUID>;
    order_item_id: z.ZodOptional<z.ZodUUID>;
    subject: z.ZodString;
    body: z.ZodString;
    attachment_path: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ตรวจเลขประจำตัวผู้เสียภาษี/เลขบัตรประชาชน 13 หลักด้วย checksum (ตรงกับฟังก์ชันในฐานข้อมูล) */
export declare function isValidThaiTaxId(id: string): boolean;
export declare const taxInvoiceRequest: z.ZodObject<{
    order_id: z.ZodUUID;
    buyer_name: z.ZodString;
    buyer_tax_id: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    buyer_branch: z.ZodDefault<z.ZodString>;
    buyer_address: z.ZodString;
    email: z.ZodEmail;
}, z.core.$strip>;
export type TaxInvoiceRequest = z.input<typeof taxInvoiceRequest>;
