/**
 * ส่งข้อความเข้า Telegram ของร้าน (Bot API sendMessage)
 *   token = env TELEGRAM_BOT_TOKEN (ฝั่ง API เท่านั้น) · chat id = ค่าตั้ง telegram (/admin/settings/telegram)
 *   เรียกจาก: คิว outbox ชนิด 'telegram' (premium/premium.outbox.ts) และปุ่มทดสอบ POST /admin/telegram/test
 * ข้อความทุกอันสร้างในฐานข้อมูล/รายงานโดยไม่มีค่าความลับ (รหัสผ่าน PIN โค้ด ลิงก์)
 */
export declare function sendTelegram(text: string, opts?: {
    chatId?: string;
    fetch?: typeof fetch;
}): Promise<void>;
