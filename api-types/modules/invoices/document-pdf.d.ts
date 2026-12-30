import { type PDFFont } from 'pdf-lib';
/**
 * แม่แบบ PDF (A4) ใช้ร่วมกันของใบเสร็จ (receipt-pdf.ts) และใบกำกับภาษี (tax-pdf.ts)
 *   โลโก้ + ชื่อเอกสาร → กล่องผู้ขาย/ลูกค้า → ตารางรายการ → ยอดรวม → QR ตรวจสอบเอกสาร
 *   โลโก้และสีมาจากค่าตั้งร้าน (document-brand.ts) · ฟอนต์ไทย Sarabun (OFL) อยู่ที่ assets/fonts/
 * ไม่ดึงข้อมูลเอง (รับข้อมูลเข้ามา) → ทดสอบได้ใน receipt-pdf.spec.ts / tax-pdf.spec.ts
 */
/** หน้าตาของร้านบนเอกสาร ← document-brand.ts */
export type DocumentBrand = {
    name: string;
    /** สีหลักของธีม เช่น #1b57c8 */
    color: string;
    /** โลโก้ PNG ย่อแล้ว (ไม่มี = ใช้ชื่อร้านแทน) */
    logo?: Uint8Array | null;
};
export type DocumentSeller = {
    seller_name: string;
    seller_tax_id: string;
    seller_branch: string;
    seller_address: string;
    seller_phone?: string;
    seller_email?: string;
};
export type DocumentPdfInput = {
    title: string;
    title_en: string;
    /** เช่น "ต้นฉบับ / ORIGINAL" */
    copy_label?: string;
    no: string;
    issued_at: string;
    seller: DocumentSeller;
    buyer: {
        name: string;
        details: string[];
    };
    lines: {
        name: string;
        quantity: number;
        amount_satang: number;
    }[];
    /** แถวก่อนยอดรวม เช่น มูลค่าก่อนภาษี · VAT */
    sums: [string, string][];
    total_satang: number;
    notes: string[];
    /** มีช่องลงชื่อผู้รับ/ผู้มีอำนาจ */
    signature?: boolean;
    /** ลิงก์หน้า /verify/<id> → พิมพ์เป็น QR */
    verify_url?: string;
    brand?: DocumentBrand;
};
export declare const money: (satang: number) => string;
/** ตัดบรรทัดให้พอดีความกว้าง: ภาษาไทยไม่มีเว้นวรรค จึงตัดตามคำ (Intl.Segmenter) */
export declare function wrapText(text: string, font: PDFFont, size: number, width: number): string[];
/** สตางค์ → ตัวอักษร เช่น 100000 → "หนึ่งพันบาทถ้วน" (ตรงกับ bahtText ฝั่งหน้าเว็บ lib/tax.ts) */
export declare function bahtText(satang: number): string;
/** คืนไฟล์ PDF เป็น bytes · รายการยาวขึ้นหน้าใหม่ให้ */
export declare function buildDocumentPdf(d: DocumentPdfInput): Promise<Uint8Array>;
