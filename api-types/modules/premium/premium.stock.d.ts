/**
 * แปลงฟอร์มสต๊อก → หน่วยขายรายจอ (ใช้ทั้งบันทึก/ดูสรุปก่อนบันทึก/แก้ชุด) — ไม่แตะฐานข้อมูล ทดสอบง่าย
 *   1 ฟอร์ม + ติ๊กจอ 2,3,4,5 → 4 หน่วย (จอ 2,3,4,5) · ไม่ติ๊กจอ = "ไม่มีหมายเลขจอ" 1 หน่วย
 *   ช่องบังคับที่ว่าง → หน่วยนั้นเป็น "ร่าง" (ยังไม่ขาย) พร้อมรายชื่อช่องที่ขาด
 * เรียกจาก premium.service.ts (saveStock, updateSet)
 */
import { type TemplateField } from './dtos/premium.dto';
export type StockForm = {
    values: Record<string, string>;
    slots: number[];
    pins: Record<string, string>;
    /** หมายเหตุ/กฎการใช้งานของฟอร์มนี้ */
    note?: string;
};
/** "2026-12-31T23:59" (เวลาไทยจากช่อง datetime-local) หรือ ISO → Date · ไม่ถูกต้อง = null */
export declare function parseThaiDateTime(v: string | undefined | null): Date | null;
/** แสดงวันเวลาไทย เช่น "31 ธ.ค. 2569 23:59 น." */
export declare function thaiDateTime(d: Date): string;
export declare function buildUnits(fields: TemplateField[], form: StockForm, customerNote?: string | null): {
    expiresAt: Date | null;
    units: {
        slot: number | null;
        payload: {
            version: 1;
            slot?: number | null | undefined;
            fields: {
                key?: string | undefined;
                kind?: string | undefined;
                label: string;
                value: string;
            }[];
            text: string;
        };
        missing: string[];
        ready: boolean;
    }[];
    problems: string[];
};
/** ช่องวันเวลา (เก็บ ISO แสดงเวลาไทย) */
export declare const isDateKind: (k?: string) => k is "expires_at" | "link_expires_at";
/**
 * กุญแจตรวจรายการซ้ำของ 1 ฟอร์ม = ค่าช่องตัวตนตัวแรก (อีเมล → โค้ด → ลิงก์เชิญ) ตัวพิมพ์เล็ก
 * ไม่มีช่องตัวตน = null (ตรวจซ้ำไม่ได้) · ใช้ใน saveStock (นำเข้า CSV + ฟอร์มปกติ)
 */
export declare function identityOf(fields: TemplateField[], values: Record<string, string>): {
    label: string;
    kind: "code" | "email" | "expires_at" | "invite_link" | "link_expires_at" | "note" | "password" | "pin" | "slot" | "text";
    value: string;
} | null;
/** ชื่อชนิดช่อง (ใช้ในข้อความแจ้ง) */
export declare const kindLabel: (k: string) => "PIN" | "ข้อความ" | "จอ/ที่" | "รหัสผ่าน" | "ลิงก์เชิญ" | "วันหมดอายุลิงก์" | "วันและเวลาหมดอายุ" | "หมายเหตุสำหรับลูกค้า" | "อีเมล" | "โค้ดเปิดใช้งาน";
