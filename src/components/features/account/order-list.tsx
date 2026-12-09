import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatTHB } from "@/lib/validators";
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

export function OrderList({ orders }: { orders: OrderView[] }) {
    if (!orders.length) return <EmptyState title="ยังไม่มีคำสั่งซื้อ" action={{ href: "/products", label: "เลือกซื้อสินค้า" }} />;
    return (
        <ul className="flex flex-col gap-3">
            {orders.map((o) => {
                const s = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
                return (
                    <li key={o.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-medium">{o.order_no}</p>
                            <Badge tone={s.tone}>{s.label}</Badge>
                        </div>
                        <ul className="text-sm text-muted-foreground">
                            {o.items.map((i) => (
                                <li key={i.id}>
                                    {i.variant.product.name} · {i.variant.name} × {i.quantity}
                                    {i.delivered_at
                                        ? i.delivery_mode_snapshot === "provider"
                                            ? " · เติมสำเร็จ"
                                            : " · ส่งมอบแล้ว"
                                        : i.game_delivery?.status === "review"
                                          ? " · ทีมงานกำลังตรวจสอบ"
                                          : ""}
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="text-muted-foreground">
                                {new Date(o.created_at).toLocaleString("th-TH", {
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
    );
}
