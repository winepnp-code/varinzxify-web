/** บรรทัดในตะกร้าที่ยังจ่ายไม่ได้: ปิดขาย หรือของไม่พอ ← ใช้ใน cart/page, checkout/page */
export const cartLineBlocked = (l: {
    stock_left?: number | null;
    variant: { active: boolean; product: { status: string } };
}) => !l.variant.active || l.variant.product.status !== "active" || l.stock_left != null;

/** รหัส error ตอนยืนยันสั่งซื้อที่ต้องกลับไปแก้ตะกร้าก่อน ← checkout-form */
export const cartBlockedCode = (code: string) => code === "out_of_stock" || code === "variant_unavailable";
