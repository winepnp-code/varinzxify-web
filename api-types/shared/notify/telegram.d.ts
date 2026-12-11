export declare function telegramTokenStatus(): Promise<{
    source: "admin" | "environment" | "none";
    canStore: boolean;
}>;
export declare function saveTelegramToken(input: unknown, actorId: string): Promise<{
    source: 'admin';
    canStore: boolean;
}>;
/**
 * ส่งข้อความเข้า Telegram ของร้าน (Bot API sendMessage)
 *   ใช้โทเคนที่บันทึกจากหลังบ้านก่อน แล้วจึงใช้ TELEGRAM_BOT_TOKEN จาก environment
 *   เรียกจาก: คิว outbox ชนิด 'telegram' (premium/premium.outbox.ts) และปุ่มทดสอบ POST /admin/telegram/test
 * ข้อความทุกอันสร้างในฐานข้อมูล/รายงานโดยไม่มีค่าความลับ (รหัสผ่าน PIN โค้ด ลิงก์)
 */
export declare function sendTelegram(text: string, opts?: {
    chatId?: string;
    fetch?: typeof fetch;
    /** ใช้แค่ TELEGRAM_BOT_TOKEN จาก env ไม่อ่านฐานข้อมูล (งาน monitor ตอนฐานข้อมูลล่ม ← admin/system-monitor.ts) */
    useEnvToken?: boolean;
}): Promise<void>;
