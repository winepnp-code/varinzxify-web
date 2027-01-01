import type { Metadata } from "next";
import { FileDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeliveryBadge, WaitingNote } from "@/components/features/account/delivery-status";
import { ORDER_STATUS } from "@/components/features/account/order-list";
import { CopyOrderButton } from "@/components/features/account/order-copy";
import PremiumDelivery from "@/components/features/account/premium-delivery";
import RevealDelivery from "@/components/features/account/reveal-delivery";
import { canPrint, justPaid, ReceiptPrinter } from "@/components/features/account/receipt-printer";
import ReviewForm from "@/components/features/account/review-form";
import AutoRefresh from "@/components/features/admin/auto-refresh";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { demoMode, getSettings } from "@/lib/data";
import { canCopyOrder } from "@/lib/order-copy";
import { playerRef } from "@/lib/player-ref";
import { cn } from "@/lib/utils";
import { paysWholesale } from "@/lib/validators/access";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "รายละเอียดคำสั่งซื้อ", robots: { index: false } };

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const actor = await requireActor(`/account/orders/${id}`);
    if (demoMode) notFound();
    const [order, settings] = await Promise.all([accountApi.order(id).catch(() => null), getSettings()]);
    if (!order) notFound();
    const s = ORDER_STATUS[order.status] ?? { label: order.status, tone: "neutral" as const };
    // แพ็กเกจแอปพรีเมียม: การ์ดรับสินค้ารวมทั้งออเดอร์ (ดูข้อมูล/คัดลอกทั้งหมด/รายชิ้น) → premium-delivery.tsx
    const premium = order.items.some((i) => i.variant.form_template_id && i.delivered_at);

    const fresh = justPaid(order.paid_at);

    return (
        <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl">{order.order_no}</h1>
                <Badge tone={s.tone}>{s.label}</Badge>
                {order.status === "processing" &&
                    order.items.some(
                        (item) =>
                            item.game_delivery?.status === "queued" || item.game_delivery?.status === "processing",
                    ) && <AutoRefresh seconds={10} label="รีเฟรชสถานะเติมเกม" />}
            </header>
            {order.status === "pending" && (
                <Link
                    href={`/payment?order=${order.id}`}
                    className="w-fit rounded-full bg-primary px-5 py-2.5 text-primary-foreground"
                >
                    ชำระเงิน
                </Link>
            )}
            {/* ร้านยกเลิกเพราะไม่พร้อมส่ง → บอกยอดเครดิตที่คืน และเงื่อนไขไม่โอนคืน */}
            {!!order.credit_refunded_satang && (
                <section className="flex flex-col gap-3 rounded-xl border border-border bg-pastel-peach/60 p-5" role="status">
                    <p className="font-medium">
                        คืนเครดิต {formatTHB(order.credit_refunded_satang)} เข้ากระเป๋าให้แล้ว
                    </p>
                    <p className="text-sm">
                        ขออภัย รายการที่ร้านส่งให้ไม่ได้ถูกยกเลิกแล้ว ใช้เครดิตซื้อสินค้าอื่นได้ทันที ·
                        ไม่สามารถโอนคืนเข้าบัญชีธนาคารได้
                    </p>
                    <Link href="/account/wallet" className={cn(buttonVariants({ size: "sm", variant: "soft" }), "w-fit")}>
                        ดูกระเป๋าเงิน
                    </Link>
                </section>
            )}
            {(premium || canCopyOrder(order)) && (
                <section aria-label="ข้อมูลการใช้งาน" className="flex flex-col gap-2">
                    <h2 className="text-lg">ข้อมูลการใช้งาน</h2>
                    <div className="flex flex-wrap gap-2">
                        {premium && <PremiumDelivery orderId={order.id} />}
                        {/* ซื้อหลายอย่างพร้อมกัน → กดครั้งเดียวได้ข้อมูลทุกชิ้น + กฎ (order-copy.tsx) */}
                        <CopyOrderButton order={order} />
                    </div>
                </section>
            )}
            {/* จ่ายแล้ว: เครื่องพิมพ์ใบสรุป (receipt-printer.tsx) · คอม = อยู่ขวา · มือถือ = เพิ่งจ่ายอยู่บน ดูย้อนหลังอยู่ล่าง */}
            <div className={cn(canPrint(order) && "grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start")}>
                {canPrint(order) && (
                    <div className={cn("space-y-3 text-center lg:order-last", !fresh && "order-last")}>
                        <ReceiptPrinter order={order} storeName={settings.store.name} printing={fresh} />
                        <Link href="/account/receipts" className="text-sm text-primary hover:underline">
                            ใบเสร็จรับเงิน PDF อยู่ที่หน้าใบเสร็จ
                        </Link>
                    </div>
                )}
                <ul className="flex flex-col gap-3">
                    {order.items.map((i) => (
                        <li key={i.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                            <div className="flex flex-wrap justify-between gap-2">
                                <p className="font-medium">
                                    {i.variant.product.name} · {i.variant.name} × {i.quantity}
                                </p>
                                <b>{formatTHB(i.unit_price_satang * i.quantity)}</b>
                            </div>
                            {/* «รับทันที» หรือ «รอส่ง · ภายใน …» (delivery-status.tsx) */}
                            <div>
                                <DeliveryBadge item={i} paidAt={order.paid_at} />
                            </div>
                            {/* บัตรเงินสด/บัตรเกม: player_uid = "CARD" (ไม่ต้องกรอก) → ไม่แสดง UID */}
                            {i.player_uid && i.player_uid !== "CARD" && (
                                <p className="text-sm text-muted-foreground">
                                    {i.bill_amount_satang ? `เลขอ้างอิงบิล ${i.player_uid}` : playerRef(i.player_uid)}
                                </p>
                            )}
                            {/* จ่ายบิล: ราคารวม = ยอดบิล + ค่าบริการ */}
                            {!!i.bill_amount_satang && (
                                <p className="text-sm text-muted-foreground">
                                    ยอดบิล {formatTHB(i.bill_amount_satang)} + ค่าบริการ{" "}
                                    {formatTHB(i.unit_price_satang - i.bill_amount_satang)}
                                </p>
                            )}
                            {i.player_server && (
                                <p className="text-sm text-muted-foreground">เซิร์ฟเวอร์ {i.player_server}</p>
                            )}
                            {i.line_sticker_delivery ? (
                                <Link
                                    href={`/line-stickers/orders/${order.id}`}
                                    className="w-fit text-sm text-primary hover:underline"
                                >
                                    ติดตามการส่งของขวัญ LINE
                                </Link>
                            ) : i.delivery_note?.startsWith("discord_gift_") ? (
                                <Link
                                    href={`/discord-gifts/orders/${order.id}`}
                                    className="w-fit text-sm text-primary hover:underline"
                                >
                                    เปิดคำสั่งซื้อ Discord Gift
                                </Link>
                            ) : i.delivery_note === "font_license_issued" ? (
                                // ใบอนุญาตฟอนต์ + ไฟล์อยู่ในคลังฟอนต์ (API modules/fonts) → ปุ่มเดียวโหลดฟอนต์ + ใบอนุญาต PDF ที่นั่น
                                <Link
                                    href="/account/fonts"
                                    className={cn(buttonVariants({ size: "sm", variant: "dark" }), "w-fit")}
                                >
                                    <FileDown aria-hidden="true" />
                                    ดาวน์โหลดฟอนต์ + ใบอนุญาต PDF
                                </Link>
                            ) : i.delivery_note === "font_email_sent" ? (
                                <p className="text-sm text-muted-foreground">ส่งฟอนต์ไปที่ {order.email} แล้ว</p>
                            ) : i.variant.product.kind === "font" &&
                              order.paid_at &&
                              !i.delivered_at &&
                              i.delivery_note !== "refunded" ? (
                                <p className="text-sm text-muted-foreground">
                                    ร้านจะส่งฟอนต์ไปที่ {order.email} ภายใน 24 ชั่วโมงหลังชำระเงิน
                                </p>
                            ) : i.variant.form_template_id && i.delivered_at ? (
                                <p className="text-sm text-muted-foreground">ส่งมอบแล้ว · ดูข้อมูลการใช้งานด้านบน</p>
                            ) : i.delivery_mode_snapshot === "provider" && i.player_uid === "CARD" && i.delivered_at ? (
                                // รหัสบัตรจาก wePAY ถูกเข้ารหัสเก็บใน inventory → เปิดดูผ่าน API /order-items/:id/delivery (เจ้าของเท่านั้น)
                                <RevealDelivery orderItemId={i.id} />
                            ) : i.delivery_mode_snapshot === "provider" ? (
                                <p className="rounded-lg bg-muted p-3 text-sm">
                                    {i.delivered_at
                                        ? "เติมเกมสำเร็จ"
                                        : i.game_delivery?.status === "review"
                                          ? "ทีมงานกำลังตรวจสอบรายการเติมเกม"
                                          : !order.paid_at
                                            ? "รอชำระเงิน"
                                            : order.status === "processing" || order.status === "paid"
                                              ? "กำลังเติมเกม"
                                              : s.label}
                                </p>
                            ) : i.delivered_at ? (
                                <RevealDelivery orderItemId={i.id} />
                            ) : order.paid_at ? (
                                <WaitingNote item={i} paidAt={order.paid_at} />
                            ) : null}
                            {order.status === "delivered" && <ReviewForm orderItemId={i.id} />}
                        </li>
                    ))}
                </ul>
            </div>
            {/* ยังไม่จ่าย/ยกเลิก: สรุปยอดธรรมดา (จ่ายแล้วอยู่บนใบที่พิมพ์) */}
            {!canPrint(order) && (
                <dl className="grid max-w-sm grid-cols-2 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">ยอดสินค้า</dt>
                    <dd className="text-right">{formatTHB(order.subtotal_satang)}</dd>
                    {order.discount_satang > 0 && (
                        <>
                            <dt className="text-muted-foreground">ส่วนลด</dt>
                            <dd className="text-right text-success">-{formatTHB(order.discount_satang)}</dd>
                        </>
                    )}
                    <dt className="font-medium">ยอดชำระ</dt>
                    <dd className="text-right font-semibold">{formatTHB(order.amount_satang)}</dd>
                </dl>
            )}
            {/* ใบเสร็จ/ใบกำกับภาษีออกต่อการชำระเงินจริง (เติมเงินหรือจ่ายตรง) → หน้า /account/tax-invoices */}
            {order.paid_at && paysWholesale(actor) && (
                <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                    ต้องการใบกำกับภาษีเต็มรูป? ถ้าจ่ายด้วยยอดเงินในกระเป๋า ให้เลือกรายการเติมเงินที่ใช้ ที่หน้า{" "}
                    <Link href="/account/tax-invoices" className="text-primary hover:underline">
                        ขอใบกำกับภาษี
                    </Link>
                </p>
            )}
        </div>
    );
}
