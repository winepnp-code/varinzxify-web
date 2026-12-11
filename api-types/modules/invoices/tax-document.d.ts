/**
 * ใบกำกับภาษีระยะ 2: สร้างไฟล์ PDF จริง → เก็บใน bucket ส่วนตัว → แนบอีเมล (docs/ROADMAP.md หัวข้อ 2)
 *
 *   คำขอ approved → generating (ล็อกกันสองงานทำพร้อมกัน) → สร้าง/เก็บ PDF → ส่งอีเมลแนบไฟล์ → emailed
 *   ยังไม่ตั้งค่าอีเมล  = เก็บ PDF ไว้ คำขอกลับเป็นสถานะเดิม (ลูกค้าดาวน์โหลดได้ · แอดมินกดส่งซ้ำได้)
 *   ผิดพลาด         = นับ tax_invoices.pdf_attempts ครบ 3 ครั้งหยุดลอง + แจ้งแอดมิน (ในเว็บ + Telegram)
 *
 * เรียกจาก: tax.service.ts (ตอนอนุมัติ / ส่งซ้ำ / ลูกค้ากดดาวน์โหลด) และงานเบื้องหลัง 'tax-invoice-pdf' (src/jobs/index.ts ทุก 5 นาที)
 * ไฟล์: tax-invoices/<user_id>/<invoice_no>.pdf (migrations/20270102000000_tax_invoice_pdf.sql)
 */
export declare const TAX_PDF_BUCKET = "tax-invoices";
/** ลองสร้าง/ส่งอัตโนมัติได้กี่ครั้งก่อนหยุดรอแอดมิน */
export declare const TAX_PDF_MAX_ATTEMPTS = 3;
/**
 * สร้าง PDF + อัปโหลด (ทับไฟล์เดิมได้) + บันทึก pdf_path · คืน path และ bytes (ใช้แนบอีเมลต่อ)
 * สร้างจากข้อมูลในฐานข้อมูลทุกครั้ง (วันที่ในไฟล์ = วันออกใบ) → ได้เอกสารเดิมเสมอ ไม่ต้องดาวน์โหลดไฟล์กลับมา
 */
export declare function ensureInvoicePdf(invoiceId: string): Promise<{
    path: string;
    bytes: Uint8Array<ArrayBufferLike>;
    inv: import(".").TaxInvoice & {
        user_id?: string;
    };
}>;
export type DeliverResult = 'emailed' | 'no_email' | 'failed' | 'busy' | 'skipped';
/**
 * สร้าง PDF + ส่งอีเมลของคำขอ 1 รายการ (ทำซ้ำได้ปลอดภัย)
 *   manual = แอดมินกดส่งซ้ำ → นับครั้งใหม่ และทำได้แม้เคยส่งแล้ว (emailed)
 */
export declare function deliverTaxInvoice(requestId: string, opts?: {
    manual?: boolean;
}): Promise<DeliverResult>;
/**
 * งานเบื้องหลัง 'tax-invoice-pdf' (ทุก 5 นาที · vercel.json):
 *   1) generating ที่ค้างเกิน 10 นาที → กลับเป็นสถานะเดิม
 *   2) คำขอ approved ที่ยังไม่มี PDF หรือยังไม่ได้ส่งอีเมล (เมื่อตั้งค่าอีเมลแล้ว) และยังลองไม่ครบ 3 ครั้ง → ทำต่อ
 */
export declare function runTaxInvoicePdf({ limit }?: {
    limit?: number | undefined;
}): Promise<{
    reset: number;
    emailed: number;
    pdf_only: number;
    failed: number;
}>;
/** ลิงก์ดาวน์โหลดชั่วคราว 5 นาที (ไม่มีไฟล์ = สร้างให้ก่อน) ← taxService.pdf */
export declare function signedInvoicePdf(invoiceId: string): Promise<{
    url: string;
    filename: string;
    expires_in: number;
}>;
