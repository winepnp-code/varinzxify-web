/** เงินที่เข้าช้ากว่านี้นับจากสร้าง QR = ไม่ซื้อให้แล้ว เก็บไว้ในกระเป๋า (ลูกค้าอาจไม่รอของแล้ว) */
export declare const LATE_BUY_MINUTES = 60;
/**
 * เวลาของสแกนจ่ายทุกแบบ มาจากค่าตั้งเดียว: หลังบ้าน → ข้อมูลรับชำระเงิน → payment_info.wallet_credit.scan_qr_minutes
 *   qr = QR แสดงกี่นาที · hold = กันของกี่นาที (เผื่อธนาคารแจ้งช้าอีก 1 นาที)
 */
export declare function scanMinutes(): Promise<{
    qr: number;
    hold: number;
}>;
