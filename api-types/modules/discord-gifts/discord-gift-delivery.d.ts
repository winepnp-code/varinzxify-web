/**
 * คิวส่ง Discord Gift: สั่งกับผู้ให้บริการ → รอลิงก์ → เก็บลิงก์แบบเข้ารหัส หรือคืนเงิน
 *   เงินคืน/ส่งมอบผ่าน settle_discord_gift() ในฐานข้อมูลเท่านั้น (ทำซ้ำได้ ไม่คืนซ้ำ)
 *   ใช้ partner_ref เดิมตลอดอายุออเดอร์ → ผู้ให้บริการไม่ตัดเครดิตซ้ำ
 */
export type Job = {
    order_id: string;
    sku: string;
    partner_ref: string;
    provider_order: string | null;
    status: 'queued' | 'processing' | 'review' | 'succeeded' | 'refunded';
    gift_enc: string | null;
    reason: string | null;
    attempts: number;
    lease: string | null;
    created_at: string;
};
type Status = 'processing' | 'review' | 'succeeded' | 'refunded';
export declare const jobs: () => import("@supabase/postgrest-js").PostgrestQueryBuilder<any, any, any, "discord_gift_jobs", unknown>;
export declare function giftUrl(value?: string | null): string | null;
export declare const orderStatus: (job: Job) => Promise<unknown>;
export declare function settle(job: Job, status: Status, provider: string | null, link: string | null, reason: string | null, lease: string | null): Promise<boolean>;
/** แปลผลจากผู้ให้บริการ (คำตอบสั่งซื้อ / ถามสถานะ / webhook) เป็นสถานะของร้าน */
export declare function complete(job: Job, raw: unknown, lease: string | null): Promise<boolean>;
/** เรียกจาก cron discord-gift-delivery · หลังลูกค้าจ่าย · หน้าสถานะออเดอร์ (app/api/v1/discord-gifts/orders/) */
export declare function workDiscordGifts(orderId?: string): Promise<number>;
/** POST /api/webhooks/discord-gift — ตรวจลายเซ็น HMAC ก่อนเชื่อข้อมูล */
export declare function receiveDiscordGift(request: Request): Promise<boolean>;
export {};
