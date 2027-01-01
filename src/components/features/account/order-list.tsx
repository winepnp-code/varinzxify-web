import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { OrderGroupBadges } from "@/components/ui/order-group-tabs";
import { EmptyState } from "@/components/ui/states";
import { formatTHB } from "@/lib/validators/money";

import { DeliveryBadge } from "./delivery-status";
import { CopyOrderButton, CopyOrdersSheet } from "./order-copy";
import PremiumDelivery from "./premium-delivery";
import { canCopyOrder } from "@/lib/order-copy";
import type { OrderView } from "@api/modules/orders";

export const ORDER_STATUS: Record<string, { label: string; tone: "pink" | "lavender" | "mint" | "peach" | "neutral" }> =
    {
        pending: { label: "รอชำระเงิน", tone: "peach" },
        paid: { label: "ชำระแล้ว", tone: "lavender" },
        processing: { label: "กำลังส่งมอบ", tone: "lavender" },
        delivered: { label: "สำเร็จ", tone: "mint" },
        failed: { label: "ชำระไม่สำเร็จ", tone: "neutral" },
        expired: { label: "หมดเวลา", tone: "neutral" },
        cancelled: { label: "ยกเลิก", tone: "neutral" },
        refunded: { label: "คืนเงินแล้ว", tone: "neutral" },
    };

/** lookup = ค้นด้วยเลขคำสั่งซื้อโดยไม่ล็อกอิน (order-lookup.tsx) → ไม่มีปุ่มคัดลอก เพราะ API ให้เฉพาะเจ้าของบัญชี */
export function OrderList({
    orders,
    lookup = false,
    empty = "ยังไม่มีคำสั่งซื้อ",
    shop = "/products",
}: {
    orders: OrderView[];
    lookup?: boolean;
    /** ข้อความ + หน้าเลือกซื้อตอนไม่มีรายการ (แท็บหมวดใน /account/orders) */
    empty?: string;
    shop?: string;
}) {
    if (!orders.length) return <EmptyState title={empty} action={{ href: shop, label: "เลือกซื้อสินค้า" }} />;
    return (
        <div className="flex flex-col gap-3">
            {!lookup && orders.some(canCopyOrder) && <CopyOrdersSheet />}
            <ul className="flex flex-col gap-3">
                {orders.map((o) => {
                    const s = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
                    return (
                        <li key={o.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-medium">{o.order_no}</p>
                                    <OrderGroupBadges items={o.items} />
                                </div>
                                <Badge tone={s.tone}>{s.label}</Badge>
                            </div>
                            <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                                {o.items.map((i) => (
                                    <li key={i.id} className="flex flex-wrap items-center gap-2">
                                        <span>
                                            {i.variant.product.name} · {i.variant.name} × {i.quantity}
                                        </span>
                                        {i.delivery_mode_snapshot === "provider" ? (
                                            i.delivered_at ? (
                                                <span>· เติมสำเร็จ</span>
                                            ) : i.game_delivery?.status === "review" ? (
                                                <span>· ทีมงานกำลังตรวจสอบ</span>
                                            ) : null
                                        ) : (
                                            // «รับทันที» / «รอส่ง · ภายใน …» / «ส่งแล้ว» (delivery-status.tsx)
                                            <DeliveryBadge item={i} paidAt={o.paid_at} />
                                        )}
                                    </li>
                                ))}
                            </ul>
                            {/* แพ็กเกจแอปพรีเมียมที่ส่งแล้ว: เปิดดู/คัดลอกได้จากประวัติเลย (premium-delivery.tsx) */}
                            <div className="flex flex-wrap gap-2 empty:hidden">
                                {o.items.some((i) => i.variant.form_template_id && i.delivered_at) && (
                                    <PremiumDelivery orderId={o.id} />
                                )}
                                {!lookup && <CopyOrderButton order={o} />}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    {/* เวลาไทยเสมอ (เซิร์ฟเวอร์กับเครื่องลูกค้าได้ข้อความตรงกัน) */}
                                    {new Date(o.created_at).toLocaleString("th-TH", {
                                        timeZone: "Asia/Bangkok",
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    })}
                                </span>
                                <b>{formatTHB(o.amount_satang)}</b>
                            </div>
                            <div className="flex gap-3 text-sm">
                                {o.status === "pending" && (
                                    <Link
                                        href={`/payment?order=${o.id}`}
                                        className="font-medium text-primary hover:underline"
                                    >
                                        ชำระเงิน
                                    </Link>
                                )}
                                <Link href={`/account/orders/${o.id}`} className="text-primary hover:underline">
                                    ดูรายละเอียด
                                </Link>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
