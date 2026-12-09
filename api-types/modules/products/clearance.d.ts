import type { StockPushSettings } from '../settings/types/settings.type';
/**
 * ดันสินค้าค้างสต๊อก (stock_push): ตัวช่วยฝั่ง API
 * ข้อมูลมาจากฐานข้อมูล clearance_list() (migrations/20261213000100_clearance.sql)
 *   = แพ็กเกจที่เติมแล้วขายไม่หมดภายในเที่ยงคืนวันนั้น และค้างตั้งแต่ min_units ชิ้น
 * ใช้โดย:
 *   product.repository.ts → ราคาลด + ป้ายบนการ์ด/หน้าสินค้า
 *   product.service.ts    → Section "ของพร้อมส่ง จัดเต็ม" หน้าแรก
 *   cart.repository.ts    → ราคาในตะกร้า (ตรงกับราคาจริงตอนสั่งซื้อใน place_order)
 *   admin/worklist        → แจ้งเตือนหลังบ้าน
 */
export interface ClearanceRow {
    variant_id: string;
    product_id: string;
    stuck_units: number;
    available: number;
    percent: number;
    price_satang: number;
    /** เปิดดันหน้าร้านอยู่ (ราคาลดใช้จริง) */
    live: boolean;
}
/** แพ็กเกจที่ค้างสต๊อกทั้งหมด (สด ไม่ cache: ราคาต้องตรงกับตอนสั่งซื้อ) */
export declare function clearanceRows(): Promise<ClearanceRow[]>;
/** เฉพาะที่ดันหน้าร้านอยู่ → Map(variant_id → แถว) ใช้แทนราคาในหน้าร้าน/ตะกร้า */
export declare function liveClearance(): Promise<Map<string, ClearanceRow>>;
/** ค่าตั้ง stock_push (ไม่มี/ไม่ครบ → ใช้ค่าเริ่มต้นจาก schema) */
export declare function stockPushSettings(): Promise<StockPushSettings>;
/** สำหรับหน้าร้าน: แพ็กเกจที่ดันอยู่ + ค่าตั้ง (ข้อความป้าย/หัวข้อ) ในครั้งเดียว */
export declare function storefrontClearance(): Promise<{
    live: Map<string, ClearanceRow>;
    settings: StockPushSettings;
}>;
/**
 * ใส่ราคาลดลงในแพ็กเกจ: sale_price = ราคาลด, original_price = ราคาเดิม (แสดงขีดฆ่า)
 * ใช้ได้ทั้งแพ็กเกจในหน้าสินค้าและในตะกร้า
 */
export declare function applyClearance<T extends {
    id: string;
    sale_price_satang: number;
    original_price_satang: number | null;
}>(v: T, live: Map<string, ClearanceRow>): T & {
    clearance: boolean;
};
