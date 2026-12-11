/**
 * งานหลังเงินเข้า (เรียกจาก webhook และการอนุมัติสลิป) — ทำซ้ำได้โดยไม่เกิดผลซ้ำ
 * 1) แจ้งเตือนในระบบ
 * 2) สินค้าโหมด provider (เติมเกม) → คิวส่งให้ผู้ให้บริการ (ดู jobs/deliver-provider)
 */
export declare function afterOrderPaid(orderId: string, opts?: {
    strict?: boolean;
}): Promise<void>;
