import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "system" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const SYSTEM_GUIDES: Guide[] = [
    {
        slug: "staff",
        audience: "admin",
        topic: "system",
        title: "ผู้ดูแลหลังบ้าน",
        summary: "เพิ่มผู้ดูแลด้วยอีเมลหรือชื่อผู้ใช้",
        permission: "staff.manage",
        pages: ["/admin/staff"],
        blocks: [
            {
                type: "step",
                text: "เพิ่มผู้ดูแลด้วยอีเมลหรือชื่อผู้ใช้",
                href: "/admin/staff",
            },
            {
                type: "step",
                text: "เลือกบทบาทให้เหมาะกับงาน",
            },
            {
                type: "warning",
                text: "ให้สิทธิ์เท่าที่จำเป็น (2FA บังคับเฉพาะ super admin)",
            },
        ],
    },
    {
        slug: "permissions",
        audience: "admin",
        topic: "system",
        title: "กำหนดสิทธิ์",
        summary: "เลือกบทบาท",
        permission: "staff.manage",
        pages: ["/admin/permissions"],
        blocks: [
            {
                type: "step",
                text: "เลือกบทบาท",
                href: "/admin/permissions",
            },
            {
                type: "step",
                text: "ติ๊กสิทธิ์ที่บทบาทนั้นทำได้",
            },
            {
                type: "step",
                text: "บันทึก",
            },
            {
                type: "warning",
                text: "สิทธิ์ตั้งค่าร้านและการเงินควรให้เฉพาะเจ้าของ",
            },
        ],
    },
    {
        slug: "audit-logs",
        audience: "admin",
        topic: "system",
        title: "ประวัติการดำเนินการ",
        summary: "กรองตามคนทำหรือช่วงวันที่",
        permission: "audit.read",
        pages: ["/admin/audit-logs"],
        blocks: [
            {
                type: "step",
                text: "กรองตามคนทำหรือช่วงวันที่",
                href: "/admin/audit-logs",
            },
            {
                type: "step",
                text: "เปิดรายการเพื่อดูว่าแก้อะไร ก่อนและหลัง",
            },
        ],
    },
    {
        slug: "storage",
        audience: "admin",
        topic: "system",
        title: "พื้นที่เก็บข้อมูล",
        summary: "ดูพื้นที่ที่ใช้",
        permission: "settings.manage",
        pages: ["/admin/storage"],
        blocks: [
            {
                type: "step",
                text: "ดูพื้นที่ที่ใช้",
                href: "/admin/storage",
            },
            {
                type: "step",
                text: "ตั้งการลบสลิปและไฟล์เก่าอัตโนมัติ",
            },
        ],
    },
    {
        slug: "system",
        audience: "admin",
        topic: "system",
        title: "สถานะระบบ",
        summary: "ดูแถบสีด้านบน: เขียว = ปกติ · เหลือง = ควรตรวจ · แดง = มีปัญหา",
        permission: "settings.manage",
        pages: ["/admin/system"],
        blocks: [
            {
                type: "step",
                text: "ดูแถบสีด้านบน: เขียว = ปกติ · เหลือง = ควรตรวจ · แดง = มีปัญหา",
                href: "/admin/system",
            },
            {
                type: "step",
                text: "รายการ «ความพร้อมก่อนเปิดขาย» ควรเป็นสีเขียวทั้งหมดก่อนเปิดร้านจริง",
            },
            {
                type: "step",
                text: "อ่านการแจ้งเตือนระบบในหน้าบัญชีของ superadmin หรือ admin",
            },
            {
                type: "step",
                text: "สมัครตัวเช็ก uptime ภายนอก (ฟรี) ใส่ลิงก์ตรวจระบบในหน้านี้",
            },
            {
                type: "warning",
                text: "ระบบตรวจตัวเองทุก 5 นาที แต่ถ้า API ดับทั้งตัวจะแจ้งเองไม่ได้ ต้องมีตัวเช็กภายนอกด้วย",
            },
            {
                type: "warning",
                text: "ข้อความแจ้งเตือนไม่มีข้อมูลลูกค้าหรือรหัสลับ",
            },
        ],
    },
    {
        slug: "settings",
        audience: "admin",
        topic: "system",
        title: "ตั้งค่าร้าน (ภาพรวม)",
        summary: "เลือกหัวข้อที่ต้องการตั้งค่า",
        permission: "settings.manage",
        pages: ["/admin/settings"],
        blocks: [
            {
                type: "step",
                text: "เลือกหัวข้อที่ต้องการตั้งค่า",
                href: "/admin/settings",
            },
            {
                type: "step",
                text: "แก้ค่าและดูพรีวิว",
            },
            {
                type: "step",
                text: "กดบันทึก แล้วเปิดหน้าร้านดูผล",
            },
        ],
    },
    {
        slug: "settings-payment-info",
        audience: "admin",
        topic: "system",
        title: "ศูนย์การเงิน (QR · บัญชี · คีย์ · wePAY)",
        summary: "ตั้งค่าเรื่องเงินทั้งหมดในหน้าเดียว",
        pages: ["/admin/money"],
        blocks: [
            {
                type: "step",
                text: "เลือกผู้ให้บริการ QR เติมเครดิต แล้วกด «สลับมาใช้» ถ้ายังไม่มีคีย์ให้ใส่คีย์ในหน้าเดียวกันก่อน",
                href: "/admin/money",
            },
            {
                type: "step",
                text: "เพิ่มบัญชีรับโอน/พร้อมเพย์",
            },
            {
                type: "step",
                text: "เปิดช่องทางที่ใช้จริง",
            },
            {
                type: "step",
                text: "ลองเปิดหน้าชำระเงินดูว่าแสดงถูก",
            },
            {
                type: "warning",
                text: "ตรวจเลขบัญชีให้ถูกทุกหลัก ลูกค้าจะโอนตามนี้",
            },
        ],
    },
];
