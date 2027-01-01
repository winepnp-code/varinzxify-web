/**
 * อีเมลแจ้งลูกค้าหลังคืนเครดิต (แจ้งเตือนในเว็บเขียนใน DB พร้อมกับการคืนเงินแล้ว)
 *   ใช้โดย: admin/operations.service.ts (ยกเลิกทั้งออเดอร์) · premium/premium.service.ts (คืนรายการแอปพรีเมียม)
 *   เงินคืนไปแล้วตอนเรียก → ส่งอีเมลไม่ผ่านแค่บันทึก log ไม่ทำให้การยกเลิกล้ม
 */
export declare function emailCreditRefund(orderId: string, amountSatang: number, reason?: string): Promise<void>;
/** เครดิตที่คืนเข้ากระเป๋าของออเดอร์นี้รวมกี่สตางค์ (0 = ไม่เคยคืน) → ป้ายในหน้ารายละเอียดคำสั่งซื้อ */
export declare function creditRefunded(orderId: string): Promise<number>;
