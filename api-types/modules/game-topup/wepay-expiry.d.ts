/** จำนวนวันที่เหลือนับตามวันที่ไทย · null = รูปแบบวันที่ผิด */
export declare function daysLeft(date: string, now: Date): number | null;
/** ข้อความเตือน · null = วันนี้ไม่ต้องเตือน */
export declare function expiryMessage(date: string, now: Date): string | null;
export declare function runWepayExpiry(now?: Date): Promise<{
    checked: boolean;
    reason: string;
    days_left?: undefined;
    alerted?: undefined;
} | {
    reason?: undefined;
    checked: boolean;
    days_left: number | null;
    alerted: boolean;
}>;
