import { rentalCycle } from '../modules/rental/billing';
/**
 * Background jobs — เรียกที่ /api/cron/<job> (ต้องส่ง Authorization: Bearer <CRON_SECRET>)
 *   งานวันละครั้ง: Vercel Cron (vercel.json) · งานที่ถี่กว่านั้น: GitHub Actions (.github/workflows/cron.yml)
 *   เพราะ Vercel แผนฟรีรัน cron ได้แค่วันละครั้ง — เพิ่ม/ย้ายงานต้องแก้ 2 ไฟล์นี้ให้ตรงกัน
 * ทุก job ทำซ้ำได้อย่างปลอดภัย (idempotent) และมี timeout ของ function กำกับ
 */
export declare const jobs: {
    readonly 'rental-cycle': typeof rentalCycle;
    readonly 'discord-gift-catalog': () => Promise<number>;
    readonly 'discord-gift-delivery': () => Promise<number>;
    /** ตรวจเงินเติมเข้า แล้วซื้อของที่สแกนจ่ายค้างไว้ (scan-pay/scan-pay.service.ts) */
    readonly 'wallet-credit': () => Promise<{
        checked: number;
        errors: number;
        scan_pay: {
            checked: number;
            errors: number;
        };
    }>;
    readonly 'deliver-game': () => Promise<{
        processed: number;
    }>;
    readonly 'line-sticker-rates': () => Promise<{
        updated: number;
        telegramRef?: undefined;
        priceChecks: number;
    } | {
        updated: number;
        telegramRef: string | null;
        priceChecks: number;
    }>;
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
        error?: undefined;
        balance?: undefined;
        alerted?: undefined;
    } | {
        checked: boolean;
        reason: string;
        error: string;
        alerted: boolean;
        balance?: undefined;
    } | {
        reason?: undefined;
        error?: undefined;
        checked: boolean;
        balance: number;
        alerted: boolean;
    }>;
    /** เครื่อง IP คงที่ของ wePAY ใกล้หมดอายุ → Telegram — วันละครั้ง 09:00 เวลาไทย (game-topup/wepay-expiry.ts) */
    readonly 'wepay-expiry': () => Promise<{
        alerted?: undefined;
        checked: boolean;
        reason: string;
        days_left?: undefined;
    } | {
        reason?: undefined;
        checked: boolean;
        days_left: number | null;
        alerted: boolean;
    }>;
    /** คืนสต๊อกของคำสั่งซื้อที่หมดเวลาจ่าย — ทุก 1 นาที */
    readonly 'release-expired': () => Promise<{
        released: number;
    }>;
    /** คิวอีเมล/แจ้งเตือนที่ยังค้าง — ทุก 1 นาที (premium/premium.outbox.ts) */
    readonly outbox: () => Promise<{
        done: number;
        failed: number;
    }>;
    /** เดิมดึงของที่หมดอายุออกจากคิว · ตอนนี้ขายตามคิวทุกชิ้น DB จึงคืน 0 เสมอ (migration 20270215000000) */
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
    /** แจ้งสมาชิกเมื่อแพ็กเกจกลับมาพร้อมขาย — ทุก 5 นาที */
    readonly 'site-restock-updates': () => Promise<{
        created: number;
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
    /** ตรวจระบบและหน้าร้าน แจ้งผู้ดูแล และช่วยระบายคิวค้าง — ทุก 5 นาที */
    readonly monitor: () => Promise<{
        level: string;
        issues: string[];
        alerted: boolean;
        recovery_attempted?: undefined;
    } | {
        level: import("../modules/admin/system-monitor").CheckLevel;
        issues: string[];
        alerted: boolean;
        recovery_attempted: boolean;
    }>;
    /** ใบกำกับภาษี: สร้าง PDF + ส่งอีเมลแนบไฟล์ที่ยังค้าง (ลองสูงสุด 3 ครั้ง) — ทุก 5 นาที (invoices/tax-document.ts) */
    readonly 'tax-invoice-pdf': () => Promise<{
        reset: number;
        pdf_only: number;
        failed: number;
    }>;
};
export type JobName = keyof typeof jobs;
export declare function runJob(name: string): Promise<number | {
    processed: number;
} | {
    done: number;
    failed: number;
} | {
    level: string;
    issues: string[];
    alerted: boolean;
    recovery_attempted?: undefined;
} | {
    level: import("../modules/admin/system-monitor").CheckLevel;
    issues: string[];
    alerted: boolean;
    recovery_attempted: boolean;
} | {
    reset: number;
    pdf_only: number;
    failed: number;
} | {
    rates_checked: number;
    updated: number;
    disabled: number;
    enabled: number;
    errors: number;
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
    checked: number;
    notices: number;
    errors: number;
} | {
    created: number;
} | {
    checked: boolean;
    reason: string;
    error?: undefined;
    balance?: undefined;
    alerted?: undefined;
} | {
    checked: boolean;
    reason: string;
    error: string;
    alerted: boolean;
    balance?: undefined;
} | {
    reason?: undefined;
    error?: undefined;
    checked: boolean;
    balance: number;
    alerted: boolean;
} | {
    alerted?: undefined;
    checked: boolean;
    reason: string;
    days_left?: undefined;
} | {
    reason?: undefined;
    checked: boolean;
    days_left: number | null;
    alerted: boolean;
} | {
    checked: number;
    errors: number;
    scan_pay: {
        checked: number;
        errors: number;
    };
} | {
    updated: number;
    telegramRef?: undefined;
    priceChecks: number;
} | {
    updated: number;
    telegramRef: string | null;
    priceChecks: number;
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
