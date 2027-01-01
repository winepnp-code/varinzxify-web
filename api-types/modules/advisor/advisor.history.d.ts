/**
 * ราคาที่เจ้าของเคยตั้ง อ่านจากประวัติการแก้ไข (audit_logs) ที่ฐานข้อมูลบันทึกเองทุกครั้งที่แก้แพ็กเกจ
 *   trigger product_variants_audit ← supabase/migrations/20261208000000_init.sql
 *   เก็บกี่วัน: ค่าตั้ง retention.audit_days (ค่าเริ่มต้น 365 วัน แก้ที่ตั้งค่าระบบ) · ใช้ที่ advisor.service.ts
 */
export interface PricePoint {
    /** เริ่มใช้ราคานี้เมื่อ · null = ตั้งไว้ก่อนช่วงที่ประวัติมี */
    at: string | null;
    retail_satang: number | null;
    wholesale_satang: number | null;
    cost_satang: number | null;
}
export interface AuditPriceRow {
    id: number;
    record_id: string;
    created_at: string;
    b_id: string | null;
    b_retail: string | null;
    b_wholesale: string | null;
    b_cost: string | null;
    a_id: string | null;
    a_retail: string | null;
    a_wholesale: string | null;
    a_cost: string | null;
}
/** แถวประวัติ (เก่า → ใหม่) → เฉพาะครั้งที่ราคาเปลี่ยนจริง เรียงใหม่สุดก่อน ต่อแพ็กเกจ */
export declare function priceTimeline(rows: AuditPriceRow[]): Map<string, PricePoint[]>;
export declare function priceHistory(variantIds: string[]): Promise<Map<string, PricePoint[]>>;
