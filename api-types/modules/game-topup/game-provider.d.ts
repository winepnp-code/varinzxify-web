export type DeliveryJob = {
    item_id: string;
    token: string;
    attempt: number;
    reference: string | null;
    sku: string;
    uid: string;
    server: string | null;
    dest_ref: string;
    is_test: boolean;
    queued_at: string | null;
};
export type DeliveryOutcome = {
    status: 'processing' | 'succeeded' | 'review' | 'refunded';
    reference: string | null;
    reason?: string;
    retrySeconds?: number;
};
export interface GameProvider {
    run(job: DeliveryJob, opts: {
        reviewAfterMinutes: number;
    }): Promise<DeliveryOutcome>;
}
/**
 * wePAY: ส่งรายการครั้งแรก → ได้ transaction_id → รอ webhook (ปกติ 1–5 นาที)
 * ถ้า webhook ไม่มา ระบบถามผลเองทุก ~1 นาที · เกินเวลาที่ตั้ง = ส่งให้ทีมงานตรวจ (ไม่คืนเงินเอง
 * เพราะยังไม่รู้ผลจริง) · wePAY ตอบล้มเหลวแน่นอน = คืนเงินเข้ากระเป๋าลูกค้าอัตโนมัติ
 */
export declare const wepayProvider: GameProvider;
