/**
 * ขอบเขตของร้านเช่า (ตั้ง RENTAL_TENANT): ไม่มี wePAY ในเว็บเช่า
 *   ร้านหลักไม่ตั้ง RENTAL_TENANT = ไม่มีอะไรถูกปิด
 *   ข้อยกเว้นเดียว: ผู้ดูแลตั้ง MAIN_SHOP_API_URL/KEY ให้ร้านนั้นเอง → เปิดเฉพาะเติมเกมผ่านร้านหลัก (modules/partner)
 * ใช้ที่: settings.service.ts (ค่าที่หน้าเว็บอ่าน) · channel.service.ts · wepay.credentials.ts · game-topup.rules.ts · tenant.ts
 */
import type { ChannelKey } from '../channels/channel.registry';
export declare const isRentalShop: () => boolean;
/** ช่องทางที่ร้านเช่าเปิดเองไม่ได้ แม้ค่าตั้งในฐานข้อมูลจะเปิดไว้ */
export declare function closedChannels(): ChannelKey[];
/** ร้านนี้ไม่มีระบบเติมเกมเลย (Robux ปิดในร้านเช่าทุกกรณี ← tenant.ts, settings.service.ts) */
export declare const topupClosed: () => boolean;
