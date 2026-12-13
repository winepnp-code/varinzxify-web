/** เฉพาะคิว LINE มีเวลาเผื่อรอ Partner API ก่อนให้ cron ถามผลต่อด้วยเลขอ้างอิงเดิม */
export declare function runLineStickerDelivery(orderId?: string): Promise<{
    processed: number;
}>;
