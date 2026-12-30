import type { DocumentBrand } from './document-pdf';
/**
 * ชื่อร้าน สีธีม และโลโก้ ที่ใช้บน PDF ใบเสร็จ/ใบกำกับภาษี (อ่านจากค่าตั้งร้าน store + theme)
 *   โลโก้ย่อด้วย sharp ให้ไฟล์ PDF เล็ก · โหลดไม่ได้ = ใช้ชื่อร้านแทน ไม่ขวางการออกเอกสาร
 */
export declare function documentBrand(): Promise<DocumentBrand>;
