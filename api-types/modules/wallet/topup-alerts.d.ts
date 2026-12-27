/** ทีมงานเพิ่ม/หัก/คืนเครดิตให้ลูกค้า → ใส่คิว (ไม่ส่งหมายเหตุที่ทีมงานพิมพ์ อาจมีข้อมูลส่วนตัว) */
export declare function queueBalanceAlert(input: {
    actorId: string;
    userId: string;
    deltaSatang: number;
    balanceSatang: number;
    refund: boolean;
}): Promise<void>;
/** ส่งข้อความที่เพิ่งเข้าคิว (ค่าเริ่มต้น = เรื่องเงิน) ผ่านตัวส่งเดิม (premium.outbox.ts) ส่งไม่สำเร็จ = ค้างในคิวให้ลองใหม่ */
export declare function sendTopupAlerts(events?: string[]): Promise<void>;
/** ส่งหลังตอบคำขอเสร็จ ลูกค้า/แอดมินไม่ต้องรอ Telegram · เรียกนอก request (เช่นเทสต์) = ข้าม */
export declare function sendTopupAlertsSoon(events?: string[]): void;
