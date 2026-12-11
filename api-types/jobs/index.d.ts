import { runGameDelivery } from '../modules/orders/game-delivery';
/**
 * Background jobs — เรียกผ่าน Vercel Cron (varinzxify-api/vercel.json) ที่ /api/cron/<job>
 * ทุก job ทำซ้ำได้อย่างปลอดภัย (idempotent) และมี timeout ของ function กำกับ
 */
export declare const jobs: {
    readonly 'deliver-game': typeof runGameDelivery;
    /** ราคาส่ง/ส่วนลดจาก wePAY → ราคาขายตามกฎกำไร — ทุก 10 นาที (game-topup/wepay-sync.ts) */
    readonly 'wepay-sync': () => Promise<{
        rates_checked: number;
        updated: number;
        disabled: number;
        enabled: number;
        errors: number;
    }>;
    /** ยอดเงิน wePAY ต่ำกว่าที่ตั้ง → แจ้งทีมงาน + Telegram วันละครั้ง — ทุกชั่วโมง (game-topup/wepay-balance.ts) */
    readonly 'wepay-balance': () => Promise<{
        checked: boolean;
        reason: string;
        balance?: undefined;
        alerted?: undefined;
    } | {
        reason?: undefined;
        checked: boolean;
        balance: number;
        alerted: boolean;
    }>;
    /** คืนสต๊อกของคำสั่งซื้อที่หมดเวลาจ่าย — ทุก 1 นาที */
    readonly 'release-expired': () => Promise<{
        released: number;
    }>;
    /** คิวแจ้งเตือน (อีเมลใบเสร็จ + แจ้งเตือนในเว็บ) ที่ส่งไม่สำเร็จ/ยังไม่ส่ง — ทุก 1 นาที (premium/premium.outbox.ts) */
    readonly outbox: () => Promise<{
        done: number;
        failed: number;
    }>;
    /** หน่วยสต๊อกแอปพรีเมียมในชุดที่เลยวันหมดอายุ → หมดอายุ — ทุก 15 นาที (modules/premium) */
    readonly 'premium-expire': () => Promise<{
        expired: number;
    }>;
    /** แอปพรีเมียม: แจ้งลูกค้าก่อนสิทธิ์หมด (ในเว็บ + คิวอีเมล) — ทุกชั่วโมง (premium/premium.ops.ts) */
    readonly 'premium-reminders': () => Promise<{
        reminded: number;
    }>;
    /** แอปพรีเมียม: รายงานทางอีเมล/Telegram (ค่าตั้ง premium_ops) — วันละครั้ง 08:00 เวลาไทย */
    readonly 'premium-report': () => Promise<{
        skipped: string;
        from?: undefined;
        to?: undefined;
        emailed?: undefined;
    } | {
        skipped?: undefined;
        from: string;
        to: string;
        emailed: boolean;
    }>;
    /** แอปพรีเมียม: ส่งรายการที่จ่ายแล้วแต่รอของ เมื่อมีของ — ทุก 5 นาที (กันพลาดกรณีเติมของทางอื่น) */
    readonly 'premium-fulfil': () => Promise<{
        delivered: number;
    }>;
    /** ตัดดาวหมดอายุ — วันละครั้ง */
    readonly 'expire-stars': () => Promise<{
        expired: number;
    }>;
    /** แจ้งเตือนแพ็กเกจใกล้หมดอายุ (3 วันก่อน) และปิดแพ็กเกจที่หมดแล้ว — วันละครั้ง */
    readonly 'subscription-reminders': () => Promise<{
        reminded: number;
        expired: number;
    }>;
    /** ตรวจสลิปซ้ำสำหรับธนาคารที่ส่งผลล่าช้า — ทุก 5 นาที */
    readonly 'recheck-slips': () => Promise<{
        checked: number;
        approved: number;
    }>;
    /** สรุปสินค้าใกล้หมดให้แอดมิน — ทุกชั่วโมง */
    readonly 'low-stock-alert': () => Promise<{
        low: number;
    }>;
    /** ลบรูปสลิปที่ตรวจแล้ว + ประวัติเก่าตามค่าตั้ง retention — วันละครั้ง 03:30 เวลาไทย (admin/retention.service.ts) */
    readonly cleanup: () => Promise<{
        skipped: 'disabled';
    } | {
        audit_logs: number;
        outbox: number;
        notifications: number;
        mail_code_lookups: number;
        price_sync_log: number;
        slips: number;
    }>;
    /** ตรวจสุขภาพระบบ + แจ้ง Telegram เมื่อมีปัญหา/กลับมาปกติ — ทุก 5 นาที (admin/system-monitor.ts) */
    readonly monitor: () => Promise<{
        level: import("../modules/admin/system-monitor").CheckLevel;
        issues: string[];
        alerted: boolean;
    }>;
    /** ใบกำกับภาษี: สร้าง PDF + ส่งอีเมลแนบไฟล์ที่ยังค้าง (ลองสูงสุด 3 ครั้ง) — ทุก 5 นาที (invoices/tax-document.ts) */
    readonly 'tax-invoice-pdf': () => Promise<{
        reset: number;
        emailed: number;
        pdf_only: number;
        failed: number;
    }>;
};
export type JobName = keyof typeof jobs;
export declare function runJob(name: string): Promise<{
    level: import("../modules/admin/system-monitor").CheckLevel;
    issues: string[];
    alerted: boolean;
} | {
    processed: number;
} | {
    skipped: 'disabled';
} | {
    audit_logs: number;
    outbox: number;
    notifications: number;
    mail_code_lookups: number;
    price_sync_log: number;
    slips: number;
} | {
    rates_checked: number;
    updated: number;
    disabled: number;
    enabled: number;
    errors: number;
} | {
    reset: number;
    emailed: number;
    pdf_only: number;
    failed: number;
} | {
    reminded: number;
} | {
    skipped: string;
    from?: undefined;
    to?: undefined;
    emailed?: undefined;
} | {
    skipped?: undefined;
    from: string;
    to: string;
    emailed: boolean;
} | {
    done: number;
    failed: number;
} | {
    checked: boolean;
    reason: string;
    balance?: undefined;
    alerted?: undefined;
} | {
    reason?: undefined;
    checked: boolean;
    balance: number;
    alerted: boolean;
} | {
    released: number;
} | {
    expired: number;
} | {
    delivered: number;
} | {
    checked: number;
    approved: number;
} | {
    low: number;
} | null>;
