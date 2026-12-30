/** ลิงก์ตรวจสอบเอกสาร (หน้าเว็บ /verify/<id>) · id เป็น uuid สุ่ม เดาไม่ได้ */
export declare const verifyUrl: (id: string) => string;
/** ลิงก์ + รูป QR สำหรับแสดงบนหน้าเว็บ */
export declare function verifyInfo(id: string): Promise<{
    url: string;
    qr: string;
}>;
/**
 * ตรวจสอบเอกสารจาก QR (ใครมีลิงก์ก็เปิดได้ ไม่ต้องเข้าระบบ)
 *   บอกแค่ว่าเป็นเอกสารจริงของร้าน เลขที่ วันที่ ยอด และสถานะ · ไม่เปิดเผยชื่อ/ที่อยู่/อีเมลลูกค้า
 */
export declare function verifyDocument(id: string): Promise<{
    title: string;
    no: string;
    amount_satang: number;
    issued_at: string;
    status: "active" | "replaced" | "voided";
}>;
