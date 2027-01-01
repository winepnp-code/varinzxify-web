/**
 * ช่องทาง "จ่ายบิล" เปิดอยู่ไหม (หลังบ้าน /admin/settings/channels · ค่าเริ่มต้น = ปิด ตรงกับ channels/channel.registry.ts)
 *   สินค้าชนิด bill จ่ายได้ที่หน้า /bills เท่านั้น (ต้องกรอกเลขอ้างอิง + เช็กยอด)
 *   ปิดช่องทาง = ซ่อนจากรายการสินค้า หน้าสินค้า และหมวดหน้าร้าน ลูกค้าจะได้ไม่เจอสินค้าที่กดซื้อไม่ได้
 * ใช้โดย: product.repository.ts (list, getBySlug) · categories/category.repository.ts (listActive)
 */
export declare function billsOpen(): Promise<boolean>;
