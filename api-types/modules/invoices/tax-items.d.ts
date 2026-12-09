/**
 * ชื่อรายการในใบกำกับภาษี (เจ้าของร้านกำหนด 6 แบบ)
 *   รหัส (code) เก็บในฐานข้อมูล: tax_requests.item / suggested_item, categories.invoice_item
 *   ชื่อที่พิมพ์ในใบ = label (ภาษาอังกฤษ) · th = คำอธิบายไทยให้แอดมินเลือก
 * เพิ่มแบบใหม่: เพิ่มที่นี่ + เพิ่มรหัสใน check ของ categories.invoice_item (migration ใหม่)
 *   หน้าเว็บอ่านรายการนี้ผ่าน API GET /admin/tax/requests (ส่ง items กลับไปด้วย)
 */
export declare const TAX_ITEMS: readonly [{
    readonly code: 'entertainment';
    readonly th: 'แอปดูหนัง ฟังเพลง';
    readonly label: 'Digital Entertainment Services';
}, {
    readonly code: 'digital_subscription';
    readonly th: 'แอปพรีเมียมทั่วไป';
    readonly label: 'Digital Subscription Services';
}, {
    readonly code: 'game_topup';
    readonly th: 'เติมเกม';
    readonly label: 'Online Game Top-up Services';
}, {
    readonly code: 'software_subscription';
    readonly th: 'โปรแกรมทำงาน';
    readonly label: 'Software Subscription Services';
}, {
    readonly code: 'gift_card';
    readonly th: 'บัตรของขวัญ';
    readonly label: 'Digital Gift Card';
}, {
    readonly code: 'digital_services';
    readonly th: 'บริการดิจิทัลอื่น ๆ';
    readonly label: 'Digital Services';
}];
export type TaxItemCode = (typeof TAX_ITEMS)[number]['code'];
export declare const TAX_ITEM_CODES: [TaxItemCode, ...TaxItemCode[]];
export declare const taxItemLabel: (code: string) => "Digital Entertainment Services" | "Digital Gift Card" | "Digital Services" | "Digital Subscription Services" | "Online Game Top-up Services" | "Software Subscription Services";
/** หมวดที่ไม่ได้ตั้งชื่อรายการ → เดาจากชนิดสินค้า */
export declare function itemForCategory(invoiceItem: string | null, kind: string): TaxItemCode;
