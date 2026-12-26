/**
 * ย้ายสต๊อกเดิม (หน้า /admin/inventory ไม่มี set_id) เข้าระบบรายจอ ชิ้นละ 1 ชุด ไม่ระบุจอ
 *   จำเป็นเพราะ buy_now() ขายเฉพาะชิ้นที่มีชุด: ไม่ย้าย = หน้าร้านนับว่าเหลือ แต่ลูกค้ากดซื้อไม่ได้
 *   แก้แถวเดิม ไม่สร้างชิ้นใหม่ · client_key ผูกกับรหัสชิ้น → พลาดกลางทางแล้วทำซ้ำได้ ไม่เกิดของซ้ำ
 *   แตะเฉพาะชิ้นที่ว่าง (กำลังขาย/ขายแล้ว ไม่ยุ่ง)
 * เรียกจาก premium.service.ts (saveVariantSetup, saveStock)
 */
export declare function adoptOldStock(variantId: string, actorId: string): Promise<number>;
