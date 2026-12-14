export interface RateLimitResult {
    ok: boolean;
    remaining: number;
    retryAfterSeconds: number;
}
export declare const LIMITS: {
    readonly api: {
        readonly limit: 60;
        readonly windowSeconds: 60;
    };
    readonly checkout: {
        readonly limit: 10;
        readonly windowSeconds: 60;
    };
    readonly lineRecipient: {
        readonly limit: 10;
        readonly windowSeconds: 60;
    };
    readonly auth: {
        readonly limit: 5;
        readonly windowSeconds: 60;
    };
    readonly claim: {
        readonly limit: 5;
        readonly windowSeconds: 600;
    };
    readonly secretary: {
        readonly limit: 8;
        readonly windowSeconds: 60;
    };
    /** การเขียนทั่วไปจากหน้าเว็บ (ตะกร้า รีวิว แจ้งปัญหา แลกรางวัล) */
    readonly write: {
        readonly limit: 30;
        readonly windowSeconds: 60;
    };
    /** อัปโหลด/ส่งสลิป — กันการเดาหรือยิงซ้ำไปยังผู้ให้บริการตรวจสลิป (มีค่าใช้จ่ายต่อครั้ง) */
    readonly slip: {
        readonly limit: 6;
        readonly windowSeconds: 600;
    };
    /** ลองโค้ดคูปอง — กันการสุ่มเดาโค้ด */
    readonly coupon: {
        readonly limit: 10;
        readonly windowSeconds: 300;
    };
    /** ค้นรหัสยืนยันจากอีเมล (/code) — ทุกครั้งต่อ IMAP ของร้าน + กันสุ่มเดาอีเมล */
    readonly mailcode: {
        readonly limit: 6;
        readonly windowSeconds: 60;
    };
};
/**
 * Sliding window ด้วย sorted set: เก็บ timestamp ของแต่ละคำขอในหน้าต่างเวลา
 * Redis ล่มหรือไม่ได้ตั้งค่า → ปล่อยผ่าน (fail-open) แต่บันทึก error เพื่อไม่ให้ทั้งร้านล่มตาม
 */
export declare function rateLimit(bucket: keyof typeof LIMITS, identifier: string, now?: number): Promise<RateLimitResult>;
export declare function clientIp(headers: Headers): string;
