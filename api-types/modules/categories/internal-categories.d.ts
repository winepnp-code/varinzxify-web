/**
 * หมวดภายใน: ระบบสร้างเองตอนลูกค้าสั่งซื้อ เพื่อให้ออเดอร์มีสินค้าอ้างอิง (หมวดปิดอยู่ ไม่ขึ้นหน้าร้าน)
 *   line-sticker-fulfilment ← migration 20270105000400 (save_line_sticker)  จัดการที่ /admin/line-stickers
 *   discord-gifts-internal  ← migration 20270118000000                      จัดการที่ /admin/discord-gifts
 * สินค้าในหมวดนี้ใช้ kind 'app' ตามค่าเริ่มต้นของตาราง แต่ไม่ใช่แอปพรีเมียม
 *   → admin/operations.service.ts productsList ไม่นำมาแสดง · ห้ามลบแถว เพราะออเดอร์เก่าอ้างถึง
 * หน้าเว็บมีรายการเดียวกันที่ varinzxify-web/src/components/features/admin/product-list.tsx (ตัวเลือกหมวด)
 */
export declare const INTERNAL_CATEGORY_SLUGS: string[];
