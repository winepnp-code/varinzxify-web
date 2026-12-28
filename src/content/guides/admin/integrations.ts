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
    {
        slug: "partner-api",
        audience: "admin",
        topic: "integrations",
        title: "ให้เว็บเช่าสั่งเติมเกมจากร้าน",
        summary: "ออกคีย์ให้เว็บเช่า แล้วเว็บเช่าส่งงานเติมเกมมาที่ร้านนี้แทนการมี wePAY เอง",
        keywords: ["api", "คีย์", "เว็บเช่า", "ตัวแทน", "พาร์ทเนอร์"],
        permission: "settings.manage",
        only: "main",
        pages: ["/admin/partners"],
        blocks: [
            { type: "step", text: "ให้เจ้าของเว็บเช่าสมัครสมาชิกที่ร้านนี้ แล้วเติมเงินเข้ากระเป๋าไว้ล่วงหน้า" },
            { type: "step", text: "ถ้าต้องการให้ได้ราคาตัวแทน ตั้งบัญชีนั้นเป็นตัวแทนก่อน", href: "/admin/customers" },
            { type: "step", text: "ใส่ชื่อเว็บกับอีเมลสมาชิก แล้วกด «ออกคีย์»", href: "/admin/partners", target: "partners.create" },
            { type: "step", text: "คัดลอกคีย์ไปใส่ที่ API ของเว็บเช่าในช่อง MAIN_SHOP_API_KEY และใส่ที่อยู่ API ในช่อง MAIN_SHOP_API_URL" },
            { type: "warning", text: "คีย์เต็มแสดงครั้งเดียว ใครมีคีย์ใช้เงินในกระเป๋าของบัญชีนั้นได้ ถ้าคีย์หลุดให้กด «ปิดคีย์» ทันที" },
            { type: "info", text: "เปิดให้สั่งเฉพาะเติมเกม ยังไม่รวม Robux บัตร เติมเงินมือถือ และจ่ายบิล" },
        ],
    },
];
