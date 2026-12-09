export type SlipCheckOutcome = {
    status: 'approved';
    message: string;
} | {
    status: 'pending';
    message: string;
} | {
    status: 'rejected';
    message: string;
};
/**
 * ตรวจสลิปหนึ่งใบ (เรียกตอนลูกค้าส่งสลิป และจาก job ตรวจซ้ำ)
 * ผ่านทุกเงื่อนไข → อนุมัติ + ยืนยันชำระ + ส่งของอัตโนมัติ · ไม่แน่ใจ → รอแอดมิน · สลิปเสีย/ซ้ำ → ปฏิเสธให้ส่งใหม่
 */
export declare function checkSlip(slipId: string): Promise<SlipCheckOutcome>;
