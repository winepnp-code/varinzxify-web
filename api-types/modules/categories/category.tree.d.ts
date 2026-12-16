/**
 * คำนวณข้อมูลต้นไม้หมวดหมู่จากรายการแบน (ไม่เรียกฐานข้อมูล ทดสอบได้ใน category.tree.spec.ts)
 * ใช้โดย category.service.ts (หน้าร้าน + หลังบ้าน) และ product.repository.ts (กรองสินค้ารวมหมวดย่อย)
 * กติกาเดียวกับฐานข้อมูล: migrations/20270106000000_category_tree.sql
 */
export interface TreeRow {
    id: string;
    slug: string;
    parent_id?: string | null;
    discount_percent?: number;
    direct_product_count: number;
}
/** หมวดนี้ + หมวดย่อยทุกชั้น (id) */
export declare function descendantIds(rows: TreeRow[], id: string): string[];
/** หมวดแม่ไล่ขึ้นไปจนถึงหมวดหลัก (ใกล้สุดก่อน) ← breadcrumb + ส่วนลดรับต่อ */
export declare function ancestors<T extends TreeRow>(rows: T[], id: string): T[];
/** เติม product_count (รวมหมวดย่อย), children_count, effective_discount */
export declare function withTree<T extends TreeRow>(rows: T[]): (T & {
    product_count: number;
    children_count: number;
    effective_discount: number;
})[];
