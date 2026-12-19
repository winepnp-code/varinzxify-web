/**
 * สถานะบอตของร้าน (หน้า /admin/settings/telegram) — ไม่ส่งโทเคนออกไป
 *   source: admin = ร้านบันทึกเองจากหลังบ้าน · environment = ใช้ TELEGRAM_BOT_TOKEN ของเซิร์ฟเวอร์ · none = ยังไม่ตั้ง
 *   bot: ชื่อบอตที่จำไว้ตอนบันทึก (ให้ผู้เช่าเห็นว่าเชื่อมบอตตัวไหนอยู่)
 */
export declare function telegramTokenStatus(): Promise<{
    source: "admin" | "environment" | "none";
    canStore: boolean;
    bot: string | null;
}>;
export declare function saveTelegramToken(input: unknown, actorId: string): Promise<{
    source: 'admin';
    canStore: boolean;
    bot: string | null;
}>;
/** ลบโทเคนที่ร้านบันทึกไว้ (เปลี่ยนบอต/เลิกใช้) → กลับไปใช้ TELEGRAM_BOT_TOKEN ของเซิร์ฟเวอร์ถ้ามี */
export declare function removeTelegramToken(): Promise<{
    source: "admin" | "environment" | "none";
    canStore: boolean;
    bot: string | null;
}>;
export type TelegramChat = {
    id: string;
    title: string;
    type: string;
};
/**
 * หาห้องที่บอตได้รับข้อความล่าสุด (Bot API getUpdates) → ให้ผู้เช่ากด "ใช้ห้องนี้" แทนการหา Chat ID เอง
 *   เรียกจาก: GET /admin/telegram/chats (premium.controller.ts)
 *   บอตในกลุ่มที่เปิด privacy mode เห็นแค่คำสั่ง → ให้ผู้ใช้พิมพ์ /start@ชื่อบอต ในกลุ่มก่อน
 *   คืนแค่ id ชื่อห้อง และชนิด (ไม่ส่งข้อความในแชตออกไป)
 */
export declare function findTelegramChats(opts?: {
    fetch?: typeof fetch;
}): Promise<TelegramChat[]>;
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
