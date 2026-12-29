import { type Actor } from '../../common/guards/actor.guard';
/**
 * ลบสลิปและประวัติเก่าอัตโนมัติ (ค่าตั้ง key `retention` ← หลังบ้าน → ตั้งค่าระบบ)
 *   งาน cron `cleanup` วันละครั้ง (src/jobs/index.ts · vercel.json) — ปิดในค่าตั้ง = ข้าม
 *   หลังบ้าน: GET /admin/retention (ดูยอดที่จะลบ + ครั้งล่าสุด) · POST /admin/retention/run (ลบตอนนี้) ← หน้า /admin/storage
 * สลิป: ลบเฉพาะไฟล์ใน bucket payment-slips ผ่าน Storage API แล้วตั้ง file_deleted_at (แถวข้อมูลการชำระเงินอยู่ครบ)
 * ประวัติ: DB retention_logs() ลบ audit_logs / outbox ที่จบแล้ว / แจ้งเตือนที่อ่านแล้ว / ประวัติค้นรหัส / ประวัติดึงราคา
 * ไฟล์ค้าง: DB storage_junk() — รูปที่อัปโหลดแล้วไม่ได้ใช้เกิน 30 วัน + สำเนาใบเสร็จ PDF เก่ากว่า 1 วัน (กดโหลดใหม่ = สร้างใหม่)
 *   (migration 20270131000000_storage_saving.sql)
 * ไม่ลบ: คำสั่งซื้อ การชำระเงิน กระเป๋าเงิน ใบกำกับภาษี (migration 20261225000200_retention.sql)
 */
export interface RetentionCounts {
    slips: number;
    audit_logs: number;
    outbox: number;
    notifications: number;
    mail_code_lookups: number;
    price_sync_log: number;
    provider_callbacks: number;
    unlinked_files: number;
    receipt_pdfs: number;
}
/**
 * ลบตามค่าตั้ง 1 รอบ · force = กดจากหลังบ้าน (ทำแม้ปิดลบอัตโนมัติไว้)
 * บันทึกผลลง audit_logs (action retention.cleanup) ให้หน้าเว็บแสดง "ลบล่าสุดเมื่อ"
 */
export declare function runRetention(opts?: {
    force?: boolean;
    actorId?: string | null;
}): Promise<{
    skipped: 'disabled';
} | {
    audit_logs: number;
    outbox: number;
    notifications: number;
    mail_code_lookups: number;
    price_sync_log: number;
    provider_callbacks: number;
    unlinked_files: number;
    receipt_pdfs: number;
    slips: number;
}>;
export declare const retentionService: {
    /** ค่าตั้ง + ยอดที่จะลบถ้ารันตอนนี้ + ผลครั้งล่าสุด */
    status(actor: Actor | null): Promise<{
        settings: {
            enabled: boolean;
            slip_days: number;
            audit_days: number;
            log_days: number;
        };
        pending: RetentionCounts;
        last: {
            at: string;
            counts: RetentionCounts;
        } | null;
    }>;
    /** ลบตอนนี้ (กดจากหน้าพื้นที่เก็บข้อมูล) */
    run(actor: Actor | null): Promise<RetentionCounts>;
};
