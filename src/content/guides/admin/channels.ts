import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "channels" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const CHANNELS_GUIDES: Guide[] = [
    {
        slug: "game-delivery",
        audience: "admin",
        topic: "channels",
        title: "คิวเติมเกม · มือถือ · บัตร",
        summary: "ดูคิวเติมเกมที่รอหรือล้มเหลว",
        permission: "orders.manage",
        only: "topup",
        pages: ["/admin/game-delivery"],
        blocks: [
            {
                type: "step",
                text: "ดูคิวเติมเกมที่รอหรือล้มเหลว",
                href: "/admin/game-delivery",
            },
            {
                type: "step",
                text: "กดลองใหม่ หรือคืนเงินเมื่อส่งไม่สำเร็จ · รายการเซลล์ Garena ให้เติมก่อนแล้วกดยืนยันสำเร็จ",
            },
            {
                type: "warning",
                text: "คืนเงินผ่านระบบเท่านั้น ระบบกันคืนเงินซ้ำให้",
            },
        ],
    },
    {
        slug: "game-topup",
        audience: "admin",
        topic: "channels",
        title: "เชื่อมต่อ wePAY",
        summary: "ใส่รหัส wePAY แล้วกดทดสอบการเชื่อมต่อ",
        permission: "orders.manage",
        only: "topup",
        pages: ["/admin/game-topup"],
        blocks: [
            {
                type: "step",
                text: "ใส่รหัส wePAY แล้วกดทดสอบการเชื่อมต่อ ที่ศูนย์การเงิน",
                href: "/admin/money",
            },
            {
                type: "step",
                text: "เลือกเกม/บริการที่จะขาย และตั้งราคาขาย",
            },
            {
                type: "step",
                text: "สลับเกมไปเติมผ่านเซลล์ Garena ได้ที่การ์ดช่องทางเติม",
            },
            {
                type: "warning",
                text: "รหัส wePAY เก็บแบบเข้ารหัสฝั่ง API ไม่ส่งมาหน้าเว็บ",
            },
        ],
    },
    {
        slug: "mail-codes",
        audience: "admin",
        topic: "channels",
        title: "รับรหัสยืนยัน (อีเมล)",
        summary: "ตั้งอีเมลที่ใช้รับรหัส",
        permission: "orders.manage",
        pages: ["/admin/mail-codes"],
        blocks: [
            {
                type: "step",
                text: "ตั้งอีเมลที่ใช้รับรหัส",
                href: "/admin/mail-codes",
            },
            {
                type: "step",
                text: "เลือกบริการที่ลูกค้าขอรหัสได้",
            },
            {
                type: "step",
                text: "ลูกค้าขอรหัสเองที่หน้า /code",
            },
            {
                type: "warning",
                text: "ระบบส่งให้ลูกค้าเฉพาะรหัสยืนยัน ไม่ส่งเนื้อหาอีเมลหรือลิงก์รีเซ็ตรหัสผ่าน",
            },
        ],
    },
];
