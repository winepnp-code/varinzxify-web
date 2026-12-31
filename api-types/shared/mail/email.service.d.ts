/** ช่องทางที่ใช้อยู่ตอนนี้ */
export declare function emailProvider(): 'resend' | 'smtp' | null;
/** ผู้ส่ง: EMAIL_FROM · ถ้ายังเป็นค่าตัวอย่างและใช้ SMTP → ใช้อีเมลที่ล็อกอิน SMTP (Gmail บังคับให้ตรงกัน) */
export declare function emailFrom(): string;
/** อีเมลทดสอบจากหลังบ้าน (ปุ่ม "ส่งอีเมลทดสอบ") */
export declare function sendTestEmail(to: string): Promise<boolean>;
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
/** ร้านยกเลิกเพราะไม่พร้อมส่ง + คืนเครดิตเข้ากระเป๋าแล้ว ← modules/orders/order.refund.ts */
export declare function sendCreditRefundEmail(input: {
    to: string;
    orderNo: string;
    orderId: string;
    amountSatang: number;
    reason?: string;
}): Promise<boolean>;
/** ส่งใบเสร็จ PDF เมื่อลูกค้ากดขอจากหน้าเอกสาร */
export declare function sendReceiptDocumentEmail(input: {
    to: string;
    receiptNo: string;
    receiptId: string;
    amountSatang: number;
    pdf: Uint8Array;
}): Promise<boolean>;
/**
 * ใบกำกับภาษีเต็มรูปแบบ (HTML ในอีเมล + แนบไฟล์ PDF ถ้ามี) — ตรวจรูปแบบกับผู้ทำบัญชีก่อนใช้งานจริง
 * เรียกจาก: modules/invoices/tax-document.ts (สร้าง PDF ด้วย tax-pdf.ts แล้วส่งมาที่นี่)
 */
export declare function sendTaxInvoiceEmail(inv: {
    id: string;
    invoice_no: string;
    buyer_name: string;
    buyer_type?: 'person' | 'company' | null;
    buyer_tax_id: string | null;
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
}, pdf?: Uint8Array, deliveryKey?: string): Promise<boolean>;
/**
 * แจ้งลูกค้าว่าใบกำกับภาษีถูกยกเลิก (เรียกจาก taxService.void → modules/invoices/tax.service.ts)
 * บอกเลขที่ เหตุผลจากร้าน และลิงก์ไปขอใบใหม่ · ไม่ส่งเลขผู้เสียภาษี/ที่อยู่ซ้ำในอีเมล
 * คืน false = ยังไม่ตั้งค่าอีเมล (ไม่ได้ส่งจริง)
 */
export declare function sendTaxInvoiceVoidedEmail(input: {
    invoiceId: string;
    invoiceNo: string;
    to: string;
    buyerName: string;
    amountSatang: number;
    reason: string;
    /** true = ตัวแทนจำหน่าย ส่งข้อมูลใหม่ผ่านเว็บเองได้ · false = ลูกค้าปลีก ให้ติดต่อร้าน */
    selfService: boolean;
}): Promise<boolean>;
/**
 * แจ้งลูกค้าว่าสิทธิ์แอปพรีเมียมใกล้หมด (คิว outbox 'unit_expiring' → premium/premium.outbox.ts)
 * ไม่มีค่าความลับ: บอกแค่ชื่อสินค้า จอ และวันหมดอายุ แล้วลิงก์ไปหน้าสินค้าของฉันเพื่อต่ออายุ/ซื้อซ้ำ
 */
export declare function sendExpiryReminder(input: {
    to: string;
    unitId: string;
    product: string;
    variant: string;
    slot: number | null;
    expiresAt: string;
}): Promise<boolean>;
/** รายงานแอปพรีเมียมทางอีเมล (premium/premium.ops.ts) — ตัวเลขสรุป ไม่มีข้อมูลลูกค้าหรือค่าความลับ */
export declare function sendPremiumReport(input: {
    to: string[];
    title: string;
    lines: [string, string][];
    key: string;
}): Promise<boolean>;
/** ชนิดอีเมลบัญชีที่ API ส่งเอง (users/auth-email.ts) แทนตัวส่งของ Supabase ที่จำกัดจำนวนต่อชั่วโมง */
export type AuthEmailKind = 'confirm' | 'recovery' | 'exists' | 'invite';
export declare function sendRentalReminder(to: string, slug: string, due: string, amount: number, key: string): Promise<boolean>;
/**
 * อีเมลยืนยันสมัคร / ตั้งรหัสใหม่ / แจ้งว่ามีบัญชีแล้ว — ผ่าน deliver() (Resend หรือ SMTP ของร้าน)
 * ส่งไม่ผ่าน = โยนข้อผิดพลาดให้ผู้เรียกแจ้งลูกค้า · ยังไม่ตั้งค่าอีเมล = คืน false
 */
export declare function sendAuthEmail(input: {
    to: string;
    kind: AuthEmailKind;
    link: string;
}): Promise<boolean>;
