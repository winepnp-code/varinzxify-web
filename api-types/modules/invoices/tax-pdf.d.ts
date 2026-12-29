import { type PDFFont } from 'pdf-lib';
import type { TaxInvoice } from './types/invoice.type';
/**
 * สร้างไฟล์ PDF ใบเสร็จรับเงิน/ใบกำกับภาษี (A4) จากข้อมูลใบที่ออกแล้ว
 *   หน้าตาเหมือนหน้าเว็บ varinzxify-client/src/app/(main)/account/tax-invoices/[id]/page.tsx
 *   ฟอนต์ไทย Sarabun (สัญญาอนุญาต OFL) อยู่ที่ assets/fonts/ · next.config.ts แนบไฟล์ไปกับ build
 *   เรียกจาก: tax-document.ts (สร้าง → เก็บใน bucket tax-invoices → แนบอีเมล)
 * ไม่ดึงข้อมูลเอง (รับข้อมูลเข้ามา) → ทดสอบได้ใน tax-pdf.spec.ts
 */
/** ข้อมูลที่ใช้วาดใบ (ส่วนหนึ่งของ TaxInvoice) */
export type TaxPdfInput = Pick<TaxInvoice, 'invoice_no' | 'buyer_type' | 'reference' | 'buyer_name' | 'buyer_tax_id' | 'buyer_branch' | 'buyer_address' | 'buyer_phone' | 'seller' | 'lines' | 'subtotal_satang' | 'vat_rate' | 'vat_satang' | 'total_satang' | 'issued_at'>;
/** สตางค์ → ตัวอักษร เช่น 100000 → "หนึ่งพันบาทถ้วน" (ตรงกับ bahtText ฝั่งหน้าเว็บ lib/tax.ts) */
export declare function bahtText(satang: number): string;
/** ตัดบรรทัดให้พอดีความกว้าง: ภาษาไทยไม่มีเว้นวรรค จึงตัดตามคำ (Intl.Segmenter) */
export declare function wrapText(text: string, font: PDFFont, size: number, width: number): string[];
/** คืนไฟล์ PDF เป็น bytes (A4 หน้าเดียว · รายการยาวเกินหน้าขึ้นหน้าใหม่ให้) */
export declare function buildTaxInvoicePdf(inv: TaxPdfInput): Promise<Uint8Array>;
