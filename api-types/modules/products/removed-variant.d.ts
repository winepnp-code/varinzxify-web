/**
 * ตัวเลือกที่แอดมิน "ลบ" แต่มีประวัติ (ออเดอร์/สต๊อก) → ปิดขาย + เติมคำนี้หน้า code แล้วซ่อนจากรายการ
 *   ข้อมูลของลูกค้าเก่ายังอยู่ครบ · กู้คืนได้ (product.service.ts restoreVariant)
 *   ใช้โดย: products · admin/operations.service.ts · premium/premium.service.ts
 */
export declare const REMOVED_PREFIX = "removed_";
export declare const isRemovedVariant: (v: object) => boolean;
