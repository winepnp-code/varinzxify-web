/** เมนูหน้าบัญชี (ใช้ทั้งฝั่งเซิร์ฟเวอร์และเมนู) */
export const ACCOUNT_SECTIONS = [
    { slug: "", label: "ข้อมูลส่วนตัว" },
    { slug: "wallet", label: "กระเป๋าเงิน" },
    { slug: "orders", label: "ประวัติคำสั่งซื้อ" },
    { slug: "payments", label: "ประวัติชำระเงิน" },
    { slug: "receipts", label: "ใบเสร็จ" },
    // หน้าแยก app/(main)/account/tax-invoices (ขอใบกำกับภาษีจากยอดเติมเงิน)
    { slug: "tax-invoices", label: "ใบกำกับภาษี" },
    // สินค้าที่ซื้อ (การ์ดรับสินค้า/คัดลอก + สถานะรอส่ง) + แพ็กเกจที่ใช้งานอยู่ → [section]/page.tsx case "packages"
    { slug: "packages", label: "สินค้าของฉัน" },
    // หน้าแยก app/(main)/account/fonts (ไฟล์ฟอนต์ + ใบรับรองสิทธิ์) ซ่อนเมื่อปิดช่องทางฟอนต์ (account/layout.tsx)
    { slug: "fonts", label: "คลังฟอนต์" },
    { slug: "favorites", label: "รายการโปรด" },
    { slug: "coupons", label: "คูปองของฉัน" },
    // หน้าแยก app/(main)/account/referrals (ลิงก์ชวนเพื่อน + เครดิตที่ได้) ซ่อนเมื่อปิดระบบแนะนำเพื่อน
    { slug: "referrals", label: "ชวนเพื่อน" },
    { slug: "stars", label: "ดาวสะสม" },
    { slug: "redemptions", label: "ประวัติแลกรางวัล" },
    { slug: "reviews", label: "รีวิวของฉัน" },
    { slug: "claims", label: "แจ้งเคลมสินค้า" },
    { slug: "notifications", label: "การแจ้งเตือน" },
    { slug: "settings", label: "ความปลอดภัย" },
] as const;
