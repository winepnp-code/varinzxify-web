/** สถานะสำหรับหลังบ้าน (ไม่มีลิงก์จริง) */
export declare const discordAlertStatus: () => Promise<{
    configured: boolean;
    enabled: boolean;
    name: string | null;
    canStore: boolean;
}>;
/** บันทึกลิงก์และ/หรือเปิดปิด · ลิงก์ใหม่ต้องใช้ได้จริงก่อนจึงทับของเดิม และเปิดแจ้งเตือนให้ทันที */
export declare function saveDiscordAlert(body: unknown, actorId: string): Promise<{
    configured: boolean;
    enabled: boolean;
    name: string | null;
    canStore: boolean;
}>;
/** ลบลิงก์ + ปิดแจ้งเตือน */
export declare function removeDiscordAlert(actorId: string): Promise<{
    configured: boolean;
    enabled: boolean;
    name: string | null;
    canStore: boolean;
}>;
/** ส่งข้อความเข้าห้อง (ยาวเกิน 2,000 ตัว Discord ไม่รับ → ผู้เรียกแบ่งก้อนมาก่อน) */
export declare function sendDiscord(text: string): Promise<void>;
