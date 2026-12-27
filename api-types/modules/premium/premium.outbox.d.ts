/**
 * ตัวทำงานคิวแจ้งเตือน (outbox) — migration 20261221000000_premium_phase2.sql (+ ชนิดงานใหม่ใน 20261223000100_premium_phase3.sql)
 *   order_paid        = อีเมลใบเสร็จ + แจ้งเตือนในเว็บ (buy_now / ต่ออายุ ใส่คิวในธุรกรรมเดียวกับการซื้อ)
 *   telegram          = แจ้งร้านทาง Telegram (DB queue_telegram) ข้อความอยู่ใน payload.text
 *   discord           = ข้อความเดียวกันเข้า Discord ของร้าน (shared/notify/discord.ts)
 *   provider_allocate = ขอโค้ด/ลิงก์จากผู้ให้บริการให้รายการที่จ่ายแล้ว (premium.provider.ts)
 *   unit_expiring     = อีเมลแจ้งลูกค้าว่าสิทธิ์ใกล้หมด (DB premium_expiry_reminders)
 * ล้มเหลว = ลองใหม่ 2/4/8/16 นาที ครบ 5 ครั้ง = failed (แอดมินกดส่งใหม่ได้ที่ งานค้าง)
 * เรียกจาก: cron 'outbox' ทุก 1 นาที (jobs/index.ts) และหลังซื้อทันที (เฉพาะออเดอร์นั้น)
 * ส่งซ้ำได้อย่างปลอดภัย: อีเมลมี idempotency key · ผู้ให้บริการได้รหัสคำขอเดิม (request_id) ทุกครั้ง
 */
export type OutboxJob = {
    id: number;
    kind: string;
    ref_id: string;
    attempts: number;
    payload: Record<string, unknown> | null;
};
/** งานแต่ละชนิด → ฟังก์ชันที่ทำ (โยนข้อผิดพลาด = ให้คิวลองใหม่) */
export declare const outboxHandlers: Record<string, (job: OutboxJob) => Promise<void>>;
export declare function runOutbox(opts?: {
    limit?: number;
    ref?: string;
}): Promise<{
    done: number;
    failed: number;
}>;
