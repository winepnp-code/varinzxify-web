import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "sales" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const SALES_GUIDES: Guide[] = [
    {
        slug: "orders",
        audience: "admin",
        topic: "sales",
        title: "คำสั่งซื้อและการส่งมอบ",
        summary: "หางานที่ต้องส่ง เปิดออเดอร์ แก้สถานะ และส่งออกไฟล์",
        keywords: ["ออเดอร์", "ส่งของ", "รอส่งมอบ", "คืนเงิน", "excel", "csv"],
        permission: "orders.manage",
        pages: ["/admin/orders"],
        blocks: [
            { type: "text", text: "หน้านี้รวมทุกคำสั่งซื้อของร้าน ออเดอร์ที่ระบบส่งของอัตโนมัติไม่ต้องทำอะไร ให้ดูเฉพาะรายการที่ค้างอยู่" },
            {
                type: "step",
                text: "กดแท็บด้านบนเพื่อดูทีละหมวด เช่น แอปพรีเมียม สติกเกอร์ LINE Robux สินค้า wePAY ฟอนต์ หรือ «ทั้งหมด» เพื่อดูรวม",
                href: "/admin/orders",
                target: "orders.groups",
            },
            {
                type: "step",
                text: "ค้นหาด้วยเลขคำสั่งซื้อหรืออีเมลลูกค้า",
                href: "/admin/orders",
                target: "orders.search",
            },
            {
                type: "step",
                text: "เลือกสถานะ «รอส่งมอบ» เพื่อดูเฉพาะงานที่ต้องทำ",
                href: "/admin/orders",
                target: "orders.status",
            },
            { type: "step", text: "กดแถวออเดอร์เพื่อเปิด ตรวจสินค้าและข้อมูลลูกค้า แล้วส่งมอบหรือแก้สถานะ ระบบแจ้งลูกค้าให้เอง" },
            {
                type: "step",
                text: "ต้องการทำบัญชี กด «ส่งออก CSV» (ค่าเริ่มต้นย้อนหลัง 30 วัน)",
                href: "/admin/orders",
                target: "orders.export",
            },
            { type: "warning", text: "การคืนเงินบันทึกในประวัติถาวรและย้อนไม่ได้ ตรวจยอดก่อนกดทุกครั้ง" },
            {
                type: "faq",
                q: "ออเดอร์ขึ้นว่าชำระแล้วแต่ลูกค้ายังไม่ได้ของ?",
                a: "สต๊อกของแพ็กเกจนั้นอาจหมด เติมสต๊อกแล้วเปิดออเดอร์กดส่งมอบอีกครั้ง",
            },
        ],
    },
    {
        slug: "payments",
        audience: "admin",
        topic: "sales",
        title: "ตรวจสลิป",
        summary: "เปิดสลิปที่รอตรวจ เทียบยอดเงิน เวลา และบัญชีปลายทาง",
        permission: "payments.manage",
        pages: ["/admin/payments"],
        blocks: [
            {
                type: "step",
                text: "เปิดสลิปที่รอตรวจ เทียบยอดเงิน เวลา และบัญชีปลายทาง",
                href: "/admin/payments",
            },
            {
                type: "step",
                text: "ตรงกัน → «อนุมัติ» · ไม่ตรง → «ปฏิเสธ» พร้อมเหตุผล",
            },
            {
                type: "warning",
                text: "ระบบตรวจสลิปซ้ำให้แล้ว แต่ควรดูยอดและชื่อบัญชีด้วยตาทุกครั้ง",
            },
            {
                type: "warning",
                text: "อนุมัติแล้วระบบเริ่มส่งสินค้าทันที ย้อนกลับไม่ได้",
            },
        ],
    },
    {
        slug: "wallet",
        audience: "admin",
        topic: "sales",
        title: "เติมเงินกระเป๋า",
        summary: "ตรวจสลิปเติมเงินแบบเดียวกับหน้าตรวจสลิป",
        permission: "payments.manage",
        pages: ["/admin/wallet"],
        blocks: [
            {
                type: "step",
                text: "ตรวจสลิปเติมเงินแบบเดียวกับหน้าตรวจสลิป",
                href: "/admin/wallet",
            },
            {
                type: "step",
                text: "อนุมัติแล้วยอดเข้ากระเป๋าลูกค้าทันที",
            },
            {
                type: "warning",
                text: "ปรับยอดลูกค้าเอง (เพิ่ม/คืนเครดิต) ทำที่หน้ารายชื่อสมาชิก → เปิดลูกค้า",
            },
        ],
    },
    {
        slug: "tax-requests",
        audience: "admin",
        topic: "sales",
        title: "ใบกำกับภาษี",
        summary: "เปิดคำขอ ตรวจชื่อ เลขภาษี และที่อยู่",
        permission: "payments.manage",
        pages: ["/admin/tax-requests", "/admin/tax-invoices"],
        blocks: [
            {
                type: "step",
                text: "เปิดคำขอ ตรวจชื่อ เลขภาษี และที่อยู่",
                href: "/admin/tax-requests",
            },
            {
                type: "step",
                text: "ดูช่อง \"ต้องตรวจเพราะ\" เทียบชื่อผู้ขอกับชื่อผู้โอนบนสลิป แล้วกดอนุมัติเพื่อออกใบ ห้ามปฏิเสธเพราะยอดน้อยหรือเป็นบุคคลธรรมดา",
            },
            {
                type: "step",
                text: "ลูกค้าแจ้งว่าข้อมูลในใบผิด: กดยกเลิกใบกำกับพร้อมเหตุผล ลูกค้าส่งข้อมูลใหม่ แล้วตรวจและอนุมัติ ระบบออกใบแทนที่อ้างเลขที่และวันที่ใบเดิมให้",
            },
            {
                type: "step",
                text: "ดูยอดสรุปรายเดือน แยกบริษัทกับบุคคล ดูว่าใคร เลขผู้เสียภาษีอะไร ได้ใบไหน และส่งออก CSV ให้ผู้ทำบัญชี",
                href: "/admin/tax-invoices",
            },
            {
                type: "warning",
                text: "ตั้งข้อมูลผู้ขายและเงื่อนไขขอใบกำกับที่ ตั้งค่า → ใบกำกับภาษี",
            },
        ],
    },
    {
        slug: "support",
        audience: "admin",
        topic: "sales",
        title: "แจ้งปัญหาและเคลมของลูกค้า",
        summary: "เปิดเรื่องที่ลูกค้าแจ้ง อ่านรายละเอียดและออเดอร์ที่เกี่ยวข้อง",
        permission: "support.manage",
        pages: ["/admin/support"],
        blocks: [
            {
                type: "step",
                text: "เปิดเรื่องที่ลูกค้าแจ้ง อ่านรายละเอียดและออเดอร์ที่เกี่ยวข้อง",
                href: "/admin/support",
            },
            {
                type: "step",
                text: "ตอบกลับหรือเปลี่ยนสถานะเป็น «กำลังแก้» / «เสร็จแล้ว»",
            },
            {
                type: "step",
                text: "ถ้าเป็นเคลม ใช้แท็บ «เคลม / รับประกัน» เพื่อเปลี่ยนของให้ลูกค้า",
            },
            {
                type: "warning",
                text: "ตรวจวันหมดประกันก่อนอนุมัติเคลม",
            },
        ],
    },
];
