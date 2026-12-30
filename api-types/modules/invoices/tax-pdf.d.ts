import { type DocumentBrand } from './document-pdf';
import type { TaxInvoice } from './types/invoice.type';
export { bahtText, wrapText } from './document-pdf';
/** ข้อมูลที่ใช้วาดใบ (ส่วนหนึ่งของ TaxInvoice) */
export type TaxPdfInput = Pick<TaxInvoice, 'invoice_no' | 'buyer_type' | 'reference' | 'buyer_name' | 'buyer_tax_id' | 'buyer_branch' | 'buyer_address' | 'buyer_phone' | 'seller' | 'lines' | 'subtotal_satang' | 'vat_rate' | 'vat_satang' | 'total_satang' | 'issued_at'> & {
    verify_url?: string;
    brand?: DocumentBrand;
};
/**
 * PDF ใบเสร็จรับเงิน/ใบกำกับภาษีเต็มรูป (แม่แบบ document-pdf.ts) · รายการบังคับตาม ม.86/4
 *   หน้าเว็บคู่กัน: varinzxify-client/src/app/(main)/account/tax-invoices/[id]/page.tsx
 *   เรียกจาก: tax-document.ts (สร้าง → เก็บใน bucket tax-invoices → แนบอีเมล)
 */
export declare function buildTaxInvoicePdf(inv: TaxPdfInput): Promise<Uint8Array>;
