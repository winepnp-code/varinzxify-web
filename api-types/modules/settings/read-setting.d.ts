import type { z } from 'zod';
import { settingSchemas } from './dtos/settings.dto';
type Schemas = typeof settingSchemas;
/**
 * อ่านค่าตั้ง 1 key ฝั่ง API (รวมค่าที่ไม่เปิดเผยหน้าร้าน) พร้อมค่าเริ่มต้นจาก settingSchemas
 * แถวไม่มี/ค่าเสีย = ใช้ค่าเริ่มต้นทั้งหมด (ไม่ล้มงาน)
 * ใช้โดย: premium (จ่ายตรง / แจ้งหมดอายุ / รายงาน) และ shared/notify/telegram.ts
 */
export declare function readSetting<K extends keyof Schemas>(key: K): Promise<z.infer<Schemas[K]>>;
export {};
