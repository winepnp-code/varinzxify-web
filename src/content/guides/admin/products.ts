import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "products" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const PRODUCTS_GUIDES: Guide[] = [
    {
        // หน้าต้นไม้หมวดหมู่ (app/admin/categories · components/features/admin/category-tree.tsx)
        slug: "categories",
        audience: "admin",
        topic: "products",
        title: "จัดหมวดหมู่สินค้า",
        summary: "แบ่งหมวดซ้อนได้ 3 ชั้น ย้าย จัดลำดับ ตั้งหมวดแนะนำ และส่วนลดทั้งหมวด",
        keywords: ["หมวด", "หมวดย่อย", "ย้ายหมวด", "เรียงหมวด", "แนะนำ", "ส่วนลดหมวด"],
        permission: "products.manage",
        pages: ["/admin/categories"],
        blocks: [
            {
                type: "step",
                text: "กด «เพิ่มหมวด» ใส่ชื่อและชื่อลิงก์ · กดชื่อหมวดเพื่อเข้าไปข้างใน แล้วเพิ่มหมวดย่อยได้อีก",
                href: "/admin/categories",
                target: "categories.new",
            },
            {
                type: "step",
                text: "กด «จัดลำดับ» แล้วลากหรือกดลูกศรขึ้น/ลง เลือกได้ว่าจะเรียงหมวดในระดับนี้ หรือหมวดแนะนำหน้าแรก",
                href: "/admin/categories",
                target: "categories.sort",
            },
            {
                type: "step",
                text: "กดรูปดาวเพื่อให้หมวดขึ้นในส่วน «หมวดแนะนำ» หน้าแรก",
                href: "/admin/categories",
                target: "categories.featured",
            },
            {
                type: "step",
                text: "กดรูป % เพื่อลดราคาทั้งหมวด หมวดย่อยจะได้ส่วนลดนี้ด้วย",
                href: "/admin/categories",
                target: "categories.discount",
            },
            {
                type: "step",
                text: "กดรูปโฟลเดอร์เพื่อย้ายหมวดไปไว้ในหมวดอื่น หรือตั้งเป็นหมวดหลัก (หมวดย่อยย้ายตามไปด้วย)",
                href: "/admin/categories",
                target: "categories.move",
            },
            {
                type: "tip",
                text: "สินค้าอยู่ได้เฉพาะหมวดชั้นในสุด หมวดที่มีสินค้าแล้วจะเพิ่มหมวดย่อยไม่ได้ ให้ย้ายสินค้าออกก่อน",
            },
            {
                type: "warning",
                text: "ส่วนลดหมวดไม่ใช้กับเติมเกม wePAY และแอปพรีเมียม ถ้ามีราคาล้างสต๊อกด้วย ระบบใช้ราคาที่ถูกกว่า ไม่ลดซ้อน",
            },
            {
                type: "faq",
                q: "ซ่อนหมวดแล้วเกิดอะไรขึ้น",
                a: "หมวดนั้น หมวดย่อยทั้งหมด และสินค้าในหมวดจะไม่แสดงหน้าร้าน กดแก้ไขหมวดแล้วเปิด «แสดงหน้าเว็บ» เพื่อแสดงอีกครั้ง",
            },
        ],
    },
    {
        slug: "products",
        audience: "admin",
        topic: "products",
        title: "จัดการสินค้าและแพ็กเกจ",
        summary: "กด «เพิ่มใหม่» → ใส่ชื่อ รูป หมวดหมู่ และรายละเอียด",
        permission: "products.manage",
        pages: ["/admin/products", "/admin/products/apps", "/admin/products/wepay"],
        blocks: [
            {
                type: "step",
                text: "เมนู «แอปพรีเมียม» รวมสินค้า สต๊อก และงานค้างของแอปไว้ในแถบเดียว · เมนู «สินค้า wePAY» เห็นเฉพาะเกม มือถือ บัตร และจ่ายบิลที่ส่งผ่าน wePAY",
                href: "/admin/products/apps",
            },
            {
                type: "step",
                text: "กด «เพิ่มใหม่» → ใส่ชื่อ รูป หมวดหมู่ และรายละเอียด",
                href: "/admin/products",
            },
            {
                type: "step",
                text: "กด «จัดลำดับ» เลือกหมวดหรือสินค้าแนะนำหน้าแรก ลากเรียงแล้วกดบันทึก · อยากยกเลิกกด «กลับไปเรียงตามยอดขาย» · สินค้าหมดจะอยู่ท้ายเสมอ",
                href: "/admin/products/apps",
                target: "products.sort",
            },
            {
                type: "step",
                text: "กด «แสดงคอลัมน์» เลือกข้อมูลที่อยากเห็นในตาราง ระบบจำไว้ในเครื่องนี้",
                href: "/admin/products/apps",
                target: "products.columns",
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
        title: "สต๊อกแอปพรีเมียม (รายจอ)",
        summary: "สร้างแม่แบบช่องข้อมูล (อีเมล รหัส จอ PIN)",
        permission: "inventory.manage",
        pages: ["/admin/premium"],
        blocks: [
            {
                type: "step",
                text: "เปิดสินค้า แล้วกด «จัดการสต๊อกสินค้า» ที่ตัวเลือกที่ต้องการ จะเจอตารางสต๊อก แล้วกด «เพิ่มสต๊อก»",
                href: "/admin/products",
            },
            {
                type: "step",
                text: "กรอกอีเมล รหัสผ่าน แล้วติ๊กเลขจอที่ขายได้ หรือกด «เลือกทั้งหมด» (1 เลข = 1 ชิ้น ขายเรียงตามเลข · «-» = ไม่ระบุจอ)",
            },
            {
                type: "step",
                text: "กดปุ่ม + สีเขียวเพื่อคัดลอกฟอร์มบนทั้งหมด แก้แค่อีเมล แล้วกดบันทึกครั้งเดียว (มีรายการซ้ำหรือข้อมูลไม่ครบ ระบบจะถามก่อน) · รอบหน้าระบบจำวันหมดอายุและจอให้",
            },
            {
                type: "step",
                text: "บันทึกแล้วกลับมาที่ตารางสต๊อก 1 ชิ้น = 1 แถว มีรหัสอ้างอิง ค้นหา แก้ หรือลบได้ · สวิตช์ในแถวเลือก «พร้อมขาย» หรือ «ซ่อน» · แก้บัญชีที่ขายแล้ว ลูกค้าเห็นข้อมูลใหม่ในประวัติทันที · «ดึงสต๊อกออก» ได้ไฟล์ข้อมูลและเลิกขายชิ้นนั้น",
            },
            {
                type: "step",
                text: "อยากได้ช่องข้อมูลแบบอื่น สร้างแม่แบบเองได้ (อีเมล รหัส จอ PIN ลิงก์)",
                href: "/admin/premium",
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
    {
        slug: "pair-deals",
        audience: "admin",
        topic: "products",
        title: "ซื้อคู่ถูกกว่า",
        summary: "จับคู่ 2 แอปแล้วลดราคาให้ลูกค้าปลีกและตัวแทน",
        keywords: ["จับคู่", "ดูโอ้", "ส่วนลด", "โปร"],
        permission: "promotions.manage",
        pages: ["/admin/pair-deals"],
        blocks: [
            { type: "step", text: "กด «จับคู่แอป» แล้วเลือก 2 แอปจากรายการ", href: "/admin/pair-deals" },
            { type: "step", text: "ใส่ส่วนลดเป็นบาท แยกลูกค้าปลีกกับตัวแทน ดูกำไรที่เหลือก่อนกดบันทึก" },
            { type: "step", text: "การ์ดคู่ขึ้นที่หน้าแรก หน้าสินค้าของทั้ง 2 แอป และหน้าโปรโมชั่น" },
            { type: "tip", text: "ราคาแอปลดลงภายหลัง เช่น Flash Sale ระบบลดส่วนลดคู่ลงเองให้เหลือกำไรขั้นต่ำเสมอ" },
            { type: "warning", text: "ต้องใส่ต้นทุนของทั้ง 2 แอปก่อน และใช้ได้กับแอปพรีเมียมแบบพร้อมส่ง" },
        ],
    },
];
