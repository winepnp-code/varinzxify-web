import { type Actor } from '../../common/guards/actor.guard';
/**
 * พื้นที่เก็บข้อมูลของเว็บ (หลังบ้าน → พื้นที่เก็บข้อมูล · สิทธิ์ settings.manage)
 *   usage            = ไฟล์แยกตามส่วน + ฐานข้อมูล + 10 ตารางใหญ่สุด ← DB storage_usage() (migration 20261225000100)
 *   assertUploadSpace = เรียกก่อนสร้าง URL อัปโหลดรูปของร้าน (operations.service.ts) เต็มแล้ว → 422 storage_full
 *                      สลิปลูกค้าไม่ผ่านตัวนี้ เพื่อให้ร้านยังขายได้แม้พื้นที่เต็ม
 * เพดาน = env SITE_STORAGE_LIMIT_MB ฝั่งเซิร์ฟเวอร์ (ใช้ตอนปล่อยเว็บเช่า: ผู้เช่า 1 ราย = เว็บแยก 1 ชุด ผู้เช่าแก้เองไม่ได้)
 * ถึง 80% → งานค้างใน Dashboard (worklist.service.ts) + Telegram วันละ 1 ครั้ง (สวิตช์ on_storage)
 */
export type StoragePart = 'products' | 'branding' | 'slips' | (string & {});
export interface StorageUsage {
    files: {
        part: StoragePart;
        count: number;
        bytes: number;
    }[];
    database: {
        bytes: number;
        tables: {
            name: string;
            bytes: number;
        }[];
    };
    total_bytes: number;
    /** null = ไม่จำกัด (ยังไม่ตั้ง SITE_STORAGE_LIMIT_MB) */
    limit_bytes: number | null;
    remaining_bytes: number | null;
    /** 0–100 (null = ไม่จำกัด) */
    percent: number | null;
}
/** เปอร์เซ็นต์ที่เริ่มเตือน */
export declare const STORAGE_WARN_PERCENT = 80;
/** เพดานพื้นที่ (ไบต์) จาก env — อ่านใหม่ทุกครั้ง (ไม่ cache) ไม่ตั้ง/ค่าผิด = ไม่จำกัด */
export declare function storageLimitBytes(): number | null;
/** คำนวณยอดใช้พื้นที่ตอนนี้ (ไม่ตรวจสิทธิ์ — ใช้ภายใน API) */
export declare function readStorageUsage(): Promise<StorageUsage>;
export declare const storageService: {
    /** GET /admin/storage */
    usage(actor: Actor | null): Promise<StorageUsage>;
};
/** ใช้ก่อนให้อัปโหลดรูปของร้าน (รูปสินค้า โลโก้ แบนเนอร์) — ไม่มีเพดาน = ผ่านเสมอ */
export declare function assertUploadSpace(): Promise<void>;
