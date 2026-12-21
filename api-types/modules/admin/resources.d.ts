import { z } from 'zod';
import type { Permission } from '../../common/guards/actor.guard';
/**
 * ทรัพยากรหลังบ้านแบบ CRUD ทั่วไป — เพิ่มตารางใหม่ได้โดยเพิ่ม config ที่นี่ที่เดียว
 * (หน้า list/ฟอร์ม/ส่งออก CSV ฝั่งเว็บสร้างจาก fields ให้อัตโนมัติ)
 * ทุกการเขียนผ่าน Zod schema และตรวจสิทธิ์ที่ service — ไม่มีการส่งชื่อคอลัมน์จากหน้าเว็บตรงไปที่ฐานข้อมูล
 */
import type { ResourceField } from './fields';
export type { FieldType, ResourceField } from './fields';
export interface ResourceConfig {
    key: string;
    table: string;
    label: string;
    permission: Permission;
    fields: ResourceField[];
    schema: z.ZodType<Record<string, unknown>>;
    search: string[];
    order: {
        column: string;
        ascending: boolean;
    };
    /** ล้างแคชหน้าร้านหลังแก้ไข */
    invalidate: string;
    /** ห้ามลบจริง: ใช้ปิดการใช้งานแทน */
    softDeleteColumn?: string;
    /** คอลัมน์ที่เก็บ path รูป: ลบไฟล์เก่าออกจาก storage เมื่อเปลี่ยนรูปหรือลบแถว */
    files?: string[];
    /** slug ว่าง = สร้างจากช่อง from ให้เอง (crud.service.ts save) · แก้แถวเดิมแล้วปล่อยว่าง = คง slug เดิม */
    autoSlug?: {
        from: string;
        prefix: string;
    };
    /** งานต่อหลังบันทึก/สลับสวิตช์ (crud.service.ts) เช่น ราคากลางฟอนต์ → อัปเดตแพ็กเกจทุกฟอนต์ */
    afterSave?: () => Promise<unknown>;
    /** ล็อกแถวของตาราง เช่น เครือฟอนต์ = categories ที่ kind = 'font' เท่านั้น: ดู/แก้/ลบได้เฉพาะแถวนี้ · สร้างใหม่ใส่ค่าให้เอง (crud.service.ts) */
    scope?: {
        column: string;
        value: string;
    };
}
export declare const RESOURCES: Record<string, ResourceConfig>;
export declare function getResource(key: string): ResourceConfig | null;
