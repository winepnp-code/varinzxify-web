/**
 * เงินเติมเข้ากระเป๋าแล้ว → ซื้อของที่สแกนจ่ายไว้ หลังตอบ webhook เสร็จ (ผู้ให้บริการรอไม่เกิน 8 วินาที)
 *   เรียกจาก wallet/credit-qr.ts และ wallet/wallet-gateway.service.ts · ไม่ใช่รายการสแกนจ่าย = ไม่ทำอะไร
 *   อยู่นอก request (เทสต์/cron) = ข้าม หน้าจ่ายเงินหรือ cron wallet-credit ซื้อให้แทน
 */
export declare function buyAfterTopup(topupId: string): void;
