import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "products" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const PRODUCTS_GUIDES: Guide[] = [
    {
        slug: "products",
        audience: "admin",
        topic: "products",
        title: "จัดการสินค้าและแพ็กเกจ",
        summary: "กด «เพิ่มใหม่» → ใส่ชื่อ รูป หมวดหมู่ และรายละเอียด",
        permission: "products.manage",
        pages: ["/admin/products"],
        blocks: [
            {
                type: "step",
                text: "กด «เพิ่มใหม่» → ใส่ชื่อ รูป หมวดหมู่ และรายละเอียด",
                href: "/admin/products",
            },
            {
                type: "step",
                text: "เพิ่มแพ็กเกจ (ราคา ระยะเวลา วิธีส่งมอบ)",
            },
            {
                type: "step",
                text: "ตั้งสถานะ «เปิดขาย» แล้วเปิดหน้าสินค้าดูว่าแสดงถูกต้อง",
            },
            {
                type: "warning",
                text: "รูปจะถูกย่อและแปลงเป็น WebP ให้อัตโนมัติ",
            },
            {
                type: "warning",
                text: "เปลี่ยนราคาแล้ว ออเดอร์เก่าไม่เปลี่ยนตาม",
            },
        ],
    },
    {
        slug: "products-new",
        audience: "admin",
        topic: "products",
        title: "เพิ่มสินค้าใหม่",
        summary: "กรอกชื่อสินค้า เลือกหมวดหมู่ และใส่รายละเอียด",
        pages: ["/admin/products/new"],
        blocks: [
            {
                type: "step",
                text: "กรอกชื่อสินค้า เลือกหมวดหมู่ และใส่รายละเอียด",
                href: "/admin/products/new",
            },
            {
                type: "step",
                text: "เพิ่มแพ็กเกจพร้อมราคา ระยะเวลา และวิธีส่งมอบ",
            },
            {
                type: "step",
                text: "บันทึกสินค้า แล้วจึงอัปโหลดรูปจากหน้าแก้ไข",
            },
        ],
    },
    {
        slug: "inventory",
        audience: "admin",
        topic: "products",
        title: "สต๊อกและนำเข้า",
        summary: "เลือกแพ็กเกจ",
        permission: "inventory.manage",
        pages: ["/admin/inventory"],
        blocks: [
            {
                type: "step",
                text: "เลือกแพ็กเกจ",
                href: "/admin/inventory",
            },
            {
                type: "step",
                text: "นำเข้าสต๊อก (วางทีละบรรทัดหรือนำเข้าไฟล์)",
            },
            {
                type: "step",
                text: "ดูจำนวนคงเหลือและรายการใกล้หมด",
            },
            {
                type: "warning",
                text: "ข้อมูลบัญชี/โค้ดถูกเข้ารหัส ไม่แสดงในหน้าร้าน",
            },
            {
                type: "warning",
                text: "ตัวเลขในเมนู = แพ็กเกจที่สต๊อกใกล้หมด",
            },
        ],
    },
    {
        slug: "premium",
        audience: "admin",
        topic: "products",
        title: "แอปพรีเมียม (สต๊อกรายจอ)",
        summary: "สร้างแม่แบบช่องข้อมูล (อีเมล รหัส จอ PIN)",
        permission: "inventory.manage",
        pages: ["/admin/premium"],
        blocks: [
            {
                type: "step",
                text: "สร้างแม่แบบช่องข้อมูล (อีเมล รหัส จอ PIN)",
                href: "/admin/premium",
            },
            {
                type: "step",
                text: "เพิ่มบัญชีและจอที่ขายได้",
            },
            {
                type: "step",
                text: "ผูกแพ็กเกจกับแม่แบบ ระบบจะส่งจอให้ลูกค้าอัตโนมัติเมื่อจ่ายเงิน",
            },
            {
                type: "warning",
                text: "แพ็กเกจที่ผูกแม่แบบซื้อได้ทีละชิ้นด้วยปุ่มซื้อทันที ไม่ผ่านตะกร้า",
            },
            {
                type: "warning",
                text: "ค่าความลับเข้ารหัสเสมอ ห้ามคัดลอกไปวางในแชตกลุ่ม",
            },
        ],
    },
];
