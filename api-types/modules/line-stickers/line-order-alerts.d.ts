export declare function queueLineCheckoutFailure(userId: string, requestId: string, productCode: string, error: unknown): Promise<void>;
/** API ในเครื่องไม่มี Vercel Cron จึงใช้ตัวส่ง outbox เดิมกับรายการแจ้งเตือน LINE ที่ถึงกำหนด */
export declare function runLocalLineOrderAlerts(): Promise<void>;
