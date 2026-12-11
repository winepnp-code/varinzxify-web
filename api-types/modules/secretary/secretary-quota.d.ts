export type QuotaResult = 'ok' | 'user' | 'store';
/** ขอใช้ 1 ครั้ง (นับทันทีถ้าได้) */
export declare function takeAiQuota(userId: string, userLimit: number, storeLimit: number): Promise<QuotaResult>;
/** คืน 1 ครั้ง เมื่อโมเดลตอบไม่ได้ */
export declare function releaseAiQuota(userId: string): Promise<void>;
/** ยอดใช้วันนี้ { mine: ของบัญชีนี้, store: ทั้งร้าน } */
export declare function aiUsageToday(userId: string): Promise<{
    mine: number;
    store: number;
}>;
