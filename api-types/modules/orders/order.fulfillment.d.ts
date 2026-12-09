/**
 * งานหลังเงินเข้า (เรียกจาก webhook และการอนุมัติสลิป) — ทำซ้ำได้โดยไม่เกิดผลซ้ำ
 * 1) ส่งอีเมลใบเสร็จ (idempotency key ต่อคำสั่งซื้อ)
 * 2) แจ้งเตือนในระบบ
 * 3) สินค้าโหมด provider (เติมเกม) → คิวส่งให้ผู้ให้บริการ (ดู jobs/deliver-provider)
 */
export declare function afterOrderPaid(orderId: string, opts?: {
    strict?: boolean;
}): Promise<void>;
