import type { DocumentBrand } from './document-pdf';
/**
 * สีธีมของร้านที่ใช้บน PDF ใบเสร็จ/ใบกำกับภาษี (อ่านจากค่าตั้งร้าน theme)
 *   หัวเอกสารขึ้นชื่อบริษัทจากค่าตั้ง tax ไม่มีโลโก้ (เจ้าของสั่ง)
 */
export declare function documentBrand(): Promise<DocumentBrand>;
