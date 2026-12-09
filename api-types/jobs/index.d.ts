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
};
export type JobName = keyof typeof jobs;
export declare function runJob(name: string): Promise<{
    processed: number;
} | {
    rates_checked: number;
    updated: number;
    disabled: number;
    enabled: number;
    errors: number;
} | {
    done: number;
    failed: number;
} | {
    released: number;
} | {
    expired: number;
} | {
    checked: number;
    approved: number;
} | {
    low: number;
} | null>;
