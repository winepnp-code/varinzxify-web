import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { canCopyOrder } from "@/lib/order-copy";
import type { OrderView } from "@api/modules/orders";

import { DeliveryBadge, WaitingNote } from "./delivery-status";
import { CopyOrderButton, CopyOrdersSheet } from "./order-copy";
import PremiumDelivery from "./premium-delivery";
import RevealDelivery from "./reveal-delivery";

/**
 * «สินค้าของฉัน» (/account/packages) ส่วน "สินค้าที่ซื้อ": การ์ดต่อออเดอร์ที่ชำระแล้ว
 *   แพ็กเกจแอปพรีเมียม (รับทันที) → การ์ดรับสินค้า + ปุ่มคัดลอก (premium-delivery.tsx)
 *   สินค้าอื่นที่ส่งแล้ว → เปิดดูข้อมูล (reveal-delivery.tsx) · ยังไม่ส่ง → สถานะ + วันที่คาดว่าได้รับ
 * ข้อมูลจาก accountApi.orders (ORDER_VIEW ฝั่ง API)
 */
const PAID = ["paid", "processing", "delivered"];

const fmt = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        dateStyle: "medium",
        timeStyle: "short",
    }) + " น.";

export function MyProducts({ orders }: { orders: OrderView[] }) {
    const paid = orders.filter((o) => PAID.includes(o.status) && o.paid_at);
    if (!paid.length) return null;
    return (
        <div className="flex flex-col gap-4">
            {paid.some(canCopyOrder) && <CopyOrdersSheet />}
            <ul className="flex flex-col gap-4">
                {paid.map((o) => {
                    const premium = o.items.some((i) => i.variant.form_template_id && i.delivered_at);
                    return (
                        <li key={o.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                <Link href={`/account/orders/${o.id}`} className="font-medium hover:underline">
                                    {o.order_no}
                                </Link>
                                <span className="text-muted-foreground">ซื้อเมื่อ {fmt(o.paid_at!)}</span>
                            </div>
                            {o.items.map((i) => (
                                <div key={i.id} className="flex flex-col gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-medium">
                                            {i.variant.product.name} · {i.variant.name}
                                        </p>
                                        <Badge tone="lavender">× {i.quantity}</Badge>
                                        <DeliveryBadge item={i} paidAt={o.paid_at} />
                                    </div>
                                    {/* แอปพรีเมียมแสดงการ์ดรวมด้านล่าง (1 ใบต่อออเดอร์) */}
                                    {i.variant.form_template_id ? null : i.delivered_at ? (
                                        i.delivery_mode_snapshot !== "provider" || i.player_uid === "CARD" ? (
                                            <RevealDelivery orderItemId={i.id} />
                                        ) : (
                                            <p className="text-sm text-muted-foreground">เติมสำเร็จ</p>
                                        )
                                    ) : (
                                        <WaitingNote item={i} paidAt={o.paid_at!} />
                                    )}
                                </div>
                            ))}
                            <div className="flex flex-wrap gap-2 empty:hidden">
                                {premium && <PremiumDelivery orderId={o.id} />}
                                <CopyOrderButton order={o} />
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
