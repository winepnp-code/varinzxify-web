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
    { slug: "favorites", label: "รายการโปรด" },
    { slug: "coupons", label: "คูปองของฉัน" },
    { slug: "stars", label: "ดาวสะสม" },
    { slug: "redemptions", label: "ประวัติแลกรางวัล" },
    { slug: "reviews", label: "รีวิวของฉัน" },
    { slug: "claims", label: "แจ้งเคลมสินค้า" },
    { slug: "notifications", label: "การแจ้งเตือน" },
    { slug: "settings", label: "ตั้งค่าบัญชี" },
] as const;
