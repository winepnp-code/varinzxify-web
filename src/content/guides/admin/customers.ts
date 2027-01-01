import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "customers" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const CUSTOMERS_GUIDES: Guide[] = [
    {
        slug: "customers",
        audience: "admin",
        topic: "customers",
        title: "รายชื่อสมาชิก",
        summary: "ค้นหาด้วยชื่อผู้ใช้ อีเมล หรือเบอร์",
        permission: "customers.read",
        pages: ["/admin/customers"],
        blocks: [
            {
                type: "step",
                text: "ค้นหาด้วยชื่อผู้ใช้ อีเมล หรือเบอร์",
                href: "/admin/customers",
            },
            {
                type: "step",
                text: "เปิดลูกค้าเพื่อดูออเดอร์ ยอดเงิน และประวัติ",
            },
            {
                type: "step",
                text: "กดจัดการหรือดินสอท้ายยอดเงิน เพื่อปรับยอดเงินและเปลี่ยนตำแหน่งได้จากหน้ารายชื่อ",
            },
            {
                type: "step",
                text: "กดถังขยะเพื่อลบสมาชิก ต้องปรับยอดเงินเป็น 0 และไม่มีคำสั่งซื้อค้างก่อน",
            },
            {
                type: "warning",
                text: "ทุกการปรับยอดถูกบันทึกในประวัติการดำเนินการ",
            },
        ],
    },
    {
        slug: "subscriptions",
        audience: "admin",
        topic: "customers",
        title: "แพ็กเกจและวันหมดอายุ",
        summary: "ดูแพ็กเกจที่ใกล้หมดอายุ",
        permission: "orders.manage",
        pages: ["/admin/subscriptions"],
        blocks: [
            {
                type: "step",
                text: "ดูแพ็กเกจที่ใกล้หมดอายุ",
                href: "/admin/subscriptions",
            },
            {
                type: "step",
                text: "ต่ออายุหรือแจ้งลูกค้าล่วงหน้า",
            },
        ],
    },
    {
        slug: "reviews",
        audience: "admin",
        topic: "customers",
        title: "จัดการรีวิว",
        summary: "อ่านรีวิวใหม่",
        permission: "reviews.moderate",
        pages: ["/admin/reviews"],
        blocks: [
            {
                type: "step",
                text: "อ่านรีวิวใหม่",
                href: "/admin/reviews",
            },
            {
                type: "step",
                text: "ซ่อนรีวิวที่ไม่เหมาะสม หรือปักหมุดรีวิวดี ๆ",
            },
        ],
    },
    {
        slug: "redemption",
        audience: "admin",
        topic: "customers",
        title: "ของรางวัลและการแลก",
        summary: "เพิ่มของรางวัลและจำนวนดาวที่ใช้แลก",
        permission: "rewards.manage",
        pages: ["/admin/redemption"],
        blocks: [
            {
                type: "step",
                text: "เพิ่มของรางวัลและจำนวนดาวที่ใช้แลก",
                href: "/admin/redemption",
            },
            {
                type: "step",
                text: "ดูคำขอแลกแล้วกดส่งมอบ",
            },
        ],
    },
    {
        slug: "referrals",
        audience: "admin",
        topic: "customers",
        title: "แนะนำเพื่อน",
        summary: "ดูว่าใครแนะนำเพื่อนมาและได้รางวัลเท่าไร",
        permission: "promotions.manage",
        pages: ["/admin/referrals", "/admin/settings/referral"],
        blocks: [
            {
                type: "step",
                text: "ดูว่าใครแนะนำเพื่อนมาและได้รางวัลเท่าไร",
                href: "/admin/referrals",
            },
            {
                type: "step",
                text: "ตั้งเครดิตที่ให้ ยอดซื้อขั้นต่ำ และเกณฑ์กำไร ดูตัวอย่างว่าร้านเหลือเท่าไรก่อนบันทึก",
                href: "/admin/settings/referral",
            },
        ],
    },
];
