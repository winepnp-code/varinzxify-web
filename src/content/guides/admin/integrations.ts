import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "integrations" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const INTEGRATIONS_GUIDES: Guide[] = [
    {
        slug: "settings-telegram",
        audience: "admin",
        topic: "integrations",
        title: "แจ้งร้านผ่าน Telegram และ Discord",
        summary: "คุยกับ @BotFather ใน Telegram → /newbot → คัดลอก Bot Token",
        pages: ["/admin/settings/telegram"],
        blocks: [
            {
                type: "step",
                text: "คุยกับ @BotFather ใน Telegram → /newbot → คัดลอก Bot Token",
                href: "/admin/settings/telegram",
            },
            {
                type: "step",
                text: "วางโทเคนในกล่อง «เชื่อมบอต Telegram» แล้วกดตรวจสอบและบันทึก",
            },
            {
                type: "step",
                text: "เพิ่มบอตเข้ากลุ่มของร้าน แล้วใส่ Chat ID ในฟอร์มด้านล่าง",
            },
            {
                type: "step",
                text: "เลือกเหตุการณ์ที่จะแจ้ง แล้วกด «ส่งข้อความทดสอบ»",
            },
            {
                type: "step",
                text: "ใช้ Discord: ตั้งค่าห้อง → การผสานรวม → สร้างเว็บฮุค แล้ววาง URL ในกล่อง «แจ้งเตือนเข้า Discord»",
            },
            {
                type: "warning",
                text: "โทเคนเก็บแบบเข้ารหัส หน้าเว็บจะไม่แสดงโทเคนเดิมอีก",
            },
            {
                type: "warning",
                text: "ข้อความแจ้งเตือนไม่มีรหัสผ่าน โค้ด หรือข้อมูลส่วนตัวลูกค้า",
            },
        ],
    },
];
