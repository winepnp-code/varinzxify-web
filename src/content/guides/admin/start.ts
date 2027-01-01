import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "start" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const START_GUIDES: Guide[] = [
    {
        slug: "getting-started",
        audience: "admin",
        topic: "start",
        title: "เริ่มต้นร้านใหม่ใน 6 ขั้น",
        summary: "ทำครั้งเดียวก่อนเปิดขายจริง ตั้งแต่ชื่อร้านจนลองซื้อเอง",
        keywords: ["เปิดร้าน", "เริ่มต้น", "ตั้งค่าครั้งแรก"],
        blocks: [
            { type: "step", text: "ใส่ชื่อร้าน คำโปรย และโลโก้ แล้วดูพรีวิวด้านล่าง", href: "/admin/settings/store" },
            { type: "step", text: "ใส่บัญชีรับเงินและพร้อมเพย์ ตรวจเลขบัญชีให้ถูกทุกหลัก", href: "/admin/money" },
            { type: "step", text: "เปิดเฉพาะช่องทางขายที่ใช้จริง", href: "/admin/settings/channels" },
            { type: "step", text: "เพิ่มสินค้า แพ็กเกจ และราคา แล้วนำเข้าสต๊อก", href: "/admin/products" },
            { type: "step", text: "ตั้งแจ้งเตือน Telegram เพื่อรู้ทันทีเมื่อมีออเดอร์", href: "/admin/settings/telegram" },
            { type: "step", text: "ลองสั่งซื้อเองหนึ่งครั้งจากหน้าร้าน ตั้งแต่ใส่ตะกร้าจนได้ของ", href: "/" },
            { type: "tip", text: "ไปที่ สถานะระบบ แล้วดูส่วน «ความพร้อมก่อนเปิดขาย» ให้เป็นสีเขียวทั้งหมดก่อนเปิดร้าน" },
        ],
    },
    {
        slug: "dashboard",
        audience: "admin",
        topic: "start",
        title: "Dashboard ภาพรวมร้าน",
        summary: "ดูการ์ดบนสุดก่อน: ยอดขาย ออเดอร์ และงานที่ค้างอยู่",
        permission: "reports.read",
        pages: ["/admin"],
        blocks: [
            {
                type: "step",
                text: "ดูการ์ดบนสุดก่อน: ยอดขาย ออเดอร์ และงานที่ค้างอยู่",
                href: "/admin",
            },
            {
                type: "step",
                text: "กดตัวเลขงานค้าง (สลิป เติมเงิน แจ้งปัญหา) เพื่อไปหน้าจัดการทันที",
            },
            {
                type: "step",
                text: "เปลี่ยนช่วงเวลาที่มุมขวาบนเพื่อดูย้อนหลัง",
            },
            {
                type: "warning",
                text: "ตัวเลขในเมนูข้างคืองานที่รอคนทำ ควรเคลียร์ให้เป็นศูนย์ทุกวัน",
            },
        ],
    },
    {
        slug: "reports",
        audience: "admin",
        topic: "start",
        title: "รายงานยอดขาย",
        summary: "เลือกช่วงวันที่",
        permission: "reports.read",
        pages: ["/admin/reports"],
        blocks: [
            {
                type: "step",
                text: "เลือกช่วงวันที่",
                href: "/admin/reports",
            },
            {
                type: "step",
                text: "ดูยอดขายแยกสินค้าและช่องทาง",
            },
            {
                type: "step",
                text: "กดส่งออกไฟล์เมื่อต้องการทำบัญชี",
            },
            {
                type: "warning",
                text: "ยอดนับเฉพาะออเดอร์ที่ชำระแล้ว ออเดอร์ที่ยกเลิกหรือคืนเงินไม่นับ",
            },
        ],
    },
    {
        slug: "secretary",
        audience: "admin",
        topic: "start",
        title: "เลขาส่วนตัว",
        summary: "กดเช็กออเดอร์หรือสต็อกใกล้หมด หรือพิมพ์เลขคำสั่งซื้อเพื่อตรวจสถานะ",
        pages: ["/admin/secretary"],
        blocks: [
            {
                type: "step",
                text: "กดเช็กออเดอร์หรือสต็อกใกล้หมด หรือพิมพ์เลขคำสั่งซื้อเพื่อตรวจสถานะ",
                href: "/admin/secretary",
            },
            {
                type: "step",
                text: "กดดูยอดขาย เลือกช่วงเวลา แล้วกดยืนยันเปิดรายงาน",
            },
            {
                type: "step",
                text: "ถ้าเปิด Gemini แล้ว ให้ติ๊กอนุญาตเมื่ออยากให้ช่วยตีความคำถามเพิ่มเติม",
            },
            {
                type: "warning",
                text: "รายงานอ่านจากระบบร้านได้แม้ไม่มีคีย์หรือโควตา AI หมด",
            },
            {
                type: "warning",
                text: "ห้ามพิมพ์รหัสผ่าน OTP หรือข้อมูลส่วนตัวลูกค้าลงในแชต",
            },
        ],
    },
    {
        slug: "advisor",
        audience: "admin",
        topic: "start",
        title: "AI แนะนำราคาและสต๊อก",
        summary: "ดูทุนต่อจอ ราคาเท่าทุน และจำนวนที่ควรเติม แล้วให้ AI ช่วยแนะนำ",
        keywords: ["OpenAI", "ทุน", "กำไร", "ขายส่ง", "ตั้งราคา", "ขาดทุน"],
        permission: "reports.financial",
        pages: ["/admin/advisor"],
        blocks: [
            {
                type: "step",
                text: "กรอกทุนทุกครั้งที่ลงสต๊อก เพื่อให้ระบบคิดทุนต่อจอได้",
                href: "/admin/premium?tab=stock",
            },
            {
                type: "step",
                text: "ตั้งกำไรที่อยากได้ต่อจอและจำนวนวันที่อยากมีของ แล้วกดบันทึก",
                href: "/admin/advisor",
            },
            { type: "step", text: "พิมพ์คำถามหรือกดคำถามตัวอย่าง แล้วกดให้ AI แนะนำ" },
            { type: "warning", text: "AI แก้ราคาหรือสต๊อกเองไม่ได้ ต้องกดแก้ที่หน้าสินค้าเอง" },
            { type: "warning", text: "ราคาเท่าทุนยังไม่รวมค่าธรรมเนียมรับเงิน ส่วนลด VIP และคูปอง" },
        ],
    },
    {
        slug: "help",
        audience: "admin",
        topic: "start",
        title: "ใช้คู่มือ พาไปดู และเขียนบทความเอง",
        summary: "หาวิธีทำงาน ให้ระบบพาไปชี้ปุ่มจริง และเพิ่มคู่มือของร้านเอง",
        keywords: ["คู่มือ", "วิธีใช้", "พาไปดู", "บทความ"],
        pages: ["/admin/help"],
        blocks: [
            {
                type: "step",
                text: "พิมพ์สิ่งที่อยากทำ เช่น สลิป สต๊อก หรือเลือกหัวข้อจากชิปด้านบน",
                href: "/admin/help",
                target: "help.search",
            },
            { type: "step", text: "เปิดบทความ แล้วกด «พาไปดู» ข้างขั้นตอน ระบบจะเปิดหน้าจริงและไฮไลต์ปุ่มที่ต้องกด" },
            { type: "step", text: "อยู่หน้าไหนก็ได้ กดไอคอนหนังสือบนเมนูเพื่อเปิด «วิธีใช้หน้านี้»" },
            {
                type: "step",
                text: "อยากเพิ่มคู่มือของร้านเอง (เช่น กติกาภายในทีม) กด «บทความของร้าน»",
                href: "/admin/help/articles",
            },
            { type: "info", text: "หน้านี้แสดงเฉพาะคู่มือของเมนูที่คุณมีสิทธิ์ใช้ และช่องทางขายที่เปิดอยู่" },
        ],
    },
];
