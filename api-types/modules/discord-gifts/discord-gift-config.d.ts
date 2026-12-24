/**
 * การเชื่อมต่อ Discord Gift Partner: ค่าที่บันทึกจากหลังบ้านมาก่อน ไม่มีค่อยใช้ env (DISCORD_GIFT_*)
 *   บันทึกที่ /admin/discord-gifts → discord-gift-connection.ts → ตาราง discord_gift_connection (เข้ารหัส)
 */
export declare const DISCORD_ENABLED_CACHE = "cms:v1:discord-gift-enabled";
export declare function discordGiftConfig(): Promise<{
    apiKey: string | null;
    webhookSecret: string | null;
    enabled: boolean;
}>;
/** หน้าร้าน Discord เปิดอยู่ไหม → เมนูหน้าเว็บ (settings.service.ts) · อ่านไม่ได้ = ถือว่าปิด ไม่ให้หน้าร้านทั้งเว็บล้ม */
export declare function discordGiftEnabled(): Promise<boolean>;
