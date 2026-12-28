import type { OrderView } from "@api/modules/orders";

/**
 * รายการไหนในคำสั่งซื้อมีข้อมูลให้ลูกค้าคัดลอก (ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์)
 * ใช้ใน features/account/order-copy.tsx, order-list.tsx, my-products.tsx และ /account/orders/[id]
 */
export type OrderItem = OrderView["items"][number];

/** แพ็กเกจแอปพรีเมียม (มีแม่แบบฟอร์ม) → ข้อมูลอยู่ที่ GET /premium/orders/:id/delivery */
export const isPremium = (i: OrderItem) => Boolean(i.variant.form_template_id);

/** ส่งแล้ว และเป็นบัญชี/โค้ด (ไม่ใช่เติมเกม ฟอนต์ ของขวัญ) */
function copyable(i: OrderItem) {
    if (!i.delivered_at) return false;
    if (isPremium(i)) return true;
    if (i.line_sticker_delivery || i.variant.product.kind === "font" || i.delivery_note?.startsWith("discord_gift_"))
        return false;
    return i.delivery_mode_snapshot !== "provider" || i.player_uid === "CARD";
}

export const copyableItems = (o: OrderView) => (o.paid_at ? o.items.filter(copyable) : []);
export const canCopyOrder = (o: OrderView) => copyableItems(o).length > 0;
