import { Badge } from "@/components/ui/badge";
import type { OrderView } from "@api/modules/orders";

/**
 * สถานะการส่งของ 1 รายการในออเดอร์ (ใช้ร่วม: หน้าออเดอร์ · ประวัติการสั่งซื้อ · สินค้าของฉัน)
 *   «รับทันที» = แพ็กเกจแอปพรีเมียม (ส่งจากสต๊อกทันทีหลังซื้อ)
 *   «รอส่ง» = พรีออเดอร์ / สั่งทำ / เปิดสิทธิ์ให้เมลลูกค้า (ส่งด้วยมือ) พร้อมวันที่คาดว่าได้รับ
 * ข้อมูลจาก ORDER_VIEW (varinzxify-api/src/modules/orders/order.repository.ts)
 */
type OrderItem = OrderView["items"][number];

const DAY = 86_400_000;

/** วันที่คาดว่าได้รับ = เวลาชำระ + ระยะเวลาสูงสุดของแพ็กเกจ (เวลาไทย) */
function eta(paidAt: string, min: number | null, max: number | null) {
    const days = max ?? min;
    if (days == null) return null;
    return new Date(new Date(paidAt).getTime() + days * DAY).toLocaleDateString("th-TH", {
        timeZone: "Asia/Bangkok",
        day: "numeric",
        month: "short",
    });
}

/** ป้ายสั้นบนรายการ */
export function DeliveryBadge({ item, paidAt }: { item: OrderItem; paidAt: string | null }) {
    if (!paidAt) return null;
    if (item.delivery_note === "refunded") return <Badge tone="neutral">ยกเลิก · คืนเครดิตแล้ว</Badge>;
    const instant = Boolean(item.variant.form_template_id);
    if (item.delivered_at) return <Badge tone="mint">{instant ? "รับทันที · ส่งแล้ว" : "ส่งแล้ว"}</Badge>;
    if (instant) return <Badge tone="mint">รับทันที</Badge>;
    const when = eta(paidAt, item.variant.lead_days_min, item.variant.lead_days_max);
    return <Badge tone="peach">{when ? `รอส่ง · ภายใน ${when}` : "รอส่ง"}</Badge>;
}

/** ข้อความสถานะของรายการที่ชำระแล้วแต่ยังไม่ได้รับ (แยกจากแพ็กเกจ «รับทันที») */
export function WaitingNote({ item, paidAt }: { item: OrderItem; paidAt: string }) {
    if (item.delivery_note === "refunded")
        return (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                ร้านไม่พร้อมส่งรายการนี้ จึงยกเลิกและคืนเครดิตเข้ากระเป๋าให้แล้ว
            </p>
        );
    const when = eta(paidAt, item.variant.lead_days_min, item.variant.lead_days_max);
    const by = when ? ` · คาดว่าได้รับภายใน ${when}` : "";
    const text =
        item.delivery_note === "preorder"
            ? `พรีออเดอร์ · รอของเข้า ระบบส่งให้อัตโนมัติตามลำดับคิว${by}`
            : item.delivery_note === "made_to_order"
              ? `กำลังทำสินค้า${by}`
              : item.delivery_note === "awaiting_stock"
                ? `ของหมดชั่วคราว · ส่งให้ทันทีเมื่อของเข้า${by}`
                : item.delivery_mode_snapshot === "manual"
                  ? `ทีมงานกำลังเปิดสิทธิ์ให้ตามข้อมูลที่คุณให้ไว้${by}`
                  : `กำลังเตรียมสินค้า ทีมงานจะส่งมอบโดยเร็ว${by}`;
    return <p className="rounded-lg bg-pastel-sky px-3 py-2 text-sm text-secondary-foreground">{text}</p>;
}
