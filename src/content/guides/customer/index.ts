import type { Guide } from "../types";

/**
 * คู่มือลูกค้าหน้าร้าน (หน้า /help) · ร้านเขียนเพิ่มเองได้ที่หลังบ้าน /admin/help/articles
 * target = data-guide ในหน้าจริง (checkout-form.tsx, ticket-form.tsx) · scripts/check-guides.mjs ตรวจว่ามีอยู่จริง
 */
export const CUSTOMER_GUIDES: Guide[] = [
    {
        slug: "how-to-buy",
        audience: "customer",
        topic: "buy",
        title: "สั่งซื้อสินค้าและรับของ",
        summary: "เลือกแพ็กเกจ ชำระเงิน แล้วรับสินค้าที่บัญชีของฉัน",
        keywords: ["ซื้อ", "ตะกร้า", "ชำระเงิน", "รับของ", "สินค้าของฉัน"],
        blocks: [
            { type: "step", text: "เลือกสินค้า แล้วเลือกแพ็กเกจที่ต้องการ", href: "/products" },
            { type: "step", text: "กด «ใส่ตะกร้า» หรือ «ซื้อทันที» แล้วไปหน้าชำระเงิน" },
            {
                type: "step",
                text: "ตรวจอีเมลสำหรับรับสินค้าและใบเสร็จ",
                href: "/checkout",
                target: "checkout.email",
            },
            {
                type: "step",
                text: "เลือกช่องทางชำระเงิน: ยอดในกระเป๋า · สแกนจ่าย · TrueMoney · โอนแล้วแนบสลิป",
                href: "/checkout",
                target: "checkout.payment",
            },
            { type: "step", text: "มีคูปองให้ใส่ก่อนยืนยัน", href: "/checkout", target: "checkout.coupon" },
            { type: "step", text: "จ่ายเสร็จแล้วเปิด «สินค้าของฉัน» เพื่อดูหรือคัดลอกสินค้า", href: "/account/packages" },
            { type: "info", text: "สินค้าส่วนใหญ่ส่งอัตโนมัติทันทีหลังจ่าย ถ้าโอนแนบสลิป ต้องรอร้านตรวจสลิปก่อน" },
            { type: "faq", q: "จ่ายแล้วแต่ยังไม่ได้ของ?", a: "ดูสถานะที่ ประวัติคำสั่งซื้อ ถ้าขึ้นรอส่งมอบนานผิดปกติ แจ้งร้านที่หน้าแจ้งปัญหา" },
        ],
    },
    {
        slug: "wallet-topup",
        audience: "customer",
        topic: "topup",
        feature: "wallet",
        title: "เติมเงินเข้ากระเป๋า",
        summary: "เติมเงินไว้ก่อน แล้วจ่ายค่าสินค้าได้ในคลิกเดียว",
        keywords: ["เติมเงิน", "กระเป๋า", "พร้อมเพย์", "truemoney", "สลิป", "ยอดเงิน"],
        blocks: [
            { type: "step", text: "เข้าสู่ระบบ แล้วไปที่กระเป๋าเงิน", href: "/account/wallet" },
            { type: "step", text: "เลือกช่องทางเติมเงิน และใส่จำนวนเงิน" },
            { type: "step", text: "จ่ายตามที่หน้าจอแสดง ช่องทางอัตโนมัติยอดเข้าทันที ส่วนแนบสลิปรอร้านตรวจ" },
            { type: "warning", text: "โอนให้ตรงยอดที่ระบบแสดง และอย่าใช้สลิปเดิมซ้ำ ระบบจะตรวจพบ" },
            { type: "tip", text: "ต้องการใบกำกับภาษีจากยอดเติมเงิน ขอได้ที่ บัญชีของฉัน → ใบกำกับภาษี" },
        ],
    },
    {
        slug: "claim",
        audience: "customer",
        topic: "claim",
        title: "แจ้งปัญหาหรือเคลมสินค้า",
        summary: "สินค้าใช้ไม่ได้ในระยะประกัน แจ้งร้านเพื่อเปลี่ยนให้ใหม่",
        keywords: ["เคลม", "ประกัน", "ใช้ไม่ได้", "แจ้งปัญหา", "ติดต่อร้าน"],
        blocks: [
            {
                type: "step",
                text: "เลือกประเภท «เคลมตามประกัน» หรือ «สอบถาม / แจ้งปัญหา»",
                href: "/support",
                target: "support.type",
            },
            { type: "step", text: "เลือกรายการที่จะเคลม (แสดงเฉพาะรายการที่ยังอยู่ในประกัน พร้อมวันเคลมได้ถึง)" },
            { type: "step", text: "อธิบายปัญหาให้ชัด แนบรูปถ้ามี แล้วกดส่ง" },
            { type: "step", text: "ติดตามคำตอบที่ บัญชีของฉัน → แจ้งเคลมสินค้า", href: "/account/claims" },
            { type: "warning", text: "รายการที่หมดประกันแล้วจะเลือกไม่ได้ ให้ใช้ «สอบถาม / แจ้งปัญหา» แทน" },
        ],
    },
    {
        slug: "account-security",
        audience: "customer",
        topic: "account",
        title: "ดูแลบัญชีและความปลอดภัย",
        summary: "เปลี่ยนรหัสผ่าน เปิดยืนยัน 2 ขั้น และดูการแจ้งเตือน",
        keywords: ["รหัสผ่าน", "2fa", "บัญชี", "แจ้งเตือน", "ลืมรหัส"],
        blocks: [
            { type: "step", text: "เปลี่ยนรหัสผ่านและเปิดยืนยันตัวตน 2 ขั้นที่หน้า ความปลอดภัย", href: "/account/settings" },
            { type: "step", text: "ดูข่าวจากร้านและสถานะออเดอร์ที่หน้า การแจ้งเตือน", href: "/account/notifications" },
            { type: "step", text: "ลืมรหัสผ่าน กด «ลืมรหัสผ่าน» ที่หน้าเข้าสู่ระบบ", href: "/forgot-password" },
            { type: "warning", text: "ร้านไม่เคยขอรหัสผ่านหรือรหัส OTP ของคุณทางแชต อย่าบอกใคร" },
        ],
    },
];
