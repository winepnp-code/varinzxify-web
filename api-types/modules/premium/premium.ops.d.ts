import { type Actor } from '../../common/guards/actor.guard';
export type PremiumReport = Awaited<ReturnType<typeof buildReport>>;
/**
 * สร้างรายงานช่วง [from, to] (วันที่ไทย รวมทั้งสองวัน)
 *   totals   = ยอดขายแอปพรีเมียมที่จ่ายในช่วงนี้ (ซื้อใหม่ / ต่ออายุ / คืนเงิน)
 *   receipts = รอบรับเข้าที่รับในช่วงนี้ + ยอดขายตลอดอายุของรอบนั้น (ต้นทุนรอบ vs รายได้จากจอที่ขาย + ต่ออายุ)
 */
export declare function buildReport(from: string, to: string): Promise<{
    from: string;
    to: string;
    totals: {
        orders: number;
        units: number;
        renewals: number;
        revenue_satang: number;
        cost_satang: number;
        profit_satang: number;
        refunded_satang: number;
    };
    receipts: {
        receipt_id: string;
        variant_id: string;
        name: string;
        received_at: string;
        source: string | null;
        cost_satang: number;
        units: number;
        sold: number;
        available: number;
        replaced: number;
        revenue_satang: number;
        renew_revenue_satang: number;
        profit_satang: number;
    }[];
}>;
export declare const premiumOps: {
    /** GET /admin/premium/report?from=YYYY-MM-DD&to=YYYY-MM-DD (ไม่ส่ง = 30 วันล่าสุด) */
    report(actor: Actor | null, q: {
        from?: string;
        to?: string;
    }): Promise<{
        from: string;
        to: string;
        totals: {
            orders: number;
            units: number;
            renewals: number;
            revenue_satang: number;
            cost_satang: number;
            profit_satang: number;
            refunded_satang: number;
        };
        receipts: {
            receipt_id: string;
            variant_id: string;
            name: string;
            received_at: string;
            source: string | null;
            cost_satang: number;
            units: number;
            sold: number;
            available: number;
            replaced: number;
            revenue_satang: number;
            renew_revenue_satang: number;
            profit_satang: number;
        }[];
    }>;
};
/** cron 'premium-reminders' — แจ้งลูกค้าก่อนสิทธิ์หมด (ครั้งเดียวต่อรอบอายุ ต่ออายุแล้วแจ้งรอบใหม่ได้) */
export declare function runExpiryReminders(): Promise<{
    reminded: number;
}>;
/**
 * cron 'premium-report' — วันละครั้ง (08:00 เวลาไทย)
 *   daily = สรุปเมื่อวาน · weekly = ทุกวันจันทร์ สรุป 7 วันก่อนหน้า
 *   อีเมล (report_emails) + Telegram (เหตุการณ์ report) · กันส่งซ้ำด้วย idempotency key ต่อวัน
 */
export declare function runPremiumReport(now?: number): Promise<{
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
