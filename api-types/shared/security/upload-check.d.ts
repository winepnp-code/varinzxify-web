/**
 * ตรวจชนิดไฟล์ที่อัปโหลดจาก "เนื้อไฟล์จริง" (magic bytes) ไม่เชื่อนามสกุลหรือ Content-Type ที่เบราว์เซอร์ส่งมา (ข้อ 18)
 * ไฟล์อัปโหลดผ่าน signed URL ไปที่ Supabase Storage ก่อน แล้ว API ตรวจตอนผูกไฟล์กับข้อมูล:
 *   รูปโปรไฟล์ (users/user.service.ts) · รูปรีวิว (reviews/review.service.ts) · สลิป (payments, wallet)
 *   ไฟล์แนบแจ้งปัญหา (support — อนุญาต PDF) · รูปสินค้า/คลังรูป (admin)
 * ไม่ตรง = ลบไฟล์ทิ้ง บันทึก log แล้วตอบ 400
 * ขนาดไฟล์จำกัดที่ bucket (file_size_limit ใน migrations/20261208000100_storage.sql ฯลฯ) และเช็กซ้ำที่นี่
 */
export type UploadKind = 'png' | 'jpeg' | 'webp' | 'avif' | 'pdf';
export declare function detectKind(head: Uint8Array): UploadKind | null;
export declare function assertUploadedFile(bucket: string, path: string, opts?: {
    allowPdf?: boolean;
    userId?: string;
    ip?: string;
}): Promise<UploadKind>;
