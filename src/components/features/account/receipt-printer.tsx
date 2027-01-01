import type { LucideIcon } from "lucide-react";
import { AppWindow, Blocks, Gamepad2, Gift, Sticker, Type } from "lucide-react";

import type { OrderGroup } from "@/lib/order-groups";
import { formatTHB } from "@/lib/validators/money";

import css from "./receipt-printer.module.css";

/** ข้อมูลที่ใช้พิมพ์ = บางช่องของคำสั่งซื้อจริงจาก API GET /orders/:id */
export type PrintableOrder = {
    order_no: string;
    status: string;
    paid_at: string | null;
    subtotal_satang: number;
    discount_satang: number;
    amount_satang: number;
    /** ร้านยกเลิกแล้วคืนเป็นเครดิต → ตราประทับ "คืนเครดิตแล้ว" */
    credit_refunded_satang?: number;
    items: {
        id: string;
        quantity: number;
        unit_price_satang: number;
        group: OrderGroup;
        variant: { name: string; product: { name: string } };
    }[];
};

const ICONS: Record<OrderGroup, LucideIcon> = {
    app: AppWindow,
    line: Sticker,
    robux: Blocks,
    topup: Gamepad2,
    font: Type,
    discord: Gift,
};

/** ตราประทับบนกระดาษ · สถานะที่ไม่อยู่ในนี้ (รอจ่าย/ยกเลิก/หมดเวลา) = ไม่พิมพ์ */
const STAMPS: Record<string, string> = {
    paid: "ชำระแล้ว",
    processing: "ชำระแล้ว",
    delivered: "ชำระแล้ว",
    refunded: "คืนเงินแล้ว",
};

export const canPrint = (order: Pick<PrintableOrder, "status" | "paid_at">) =>
    !!order.paid_at && order.status in STAMPS;

/** จ่ายมาไม่เกิน 10 นาที = เล่นตอนกระดาษเลื่อนออกมา · นานกว่านั้นแสดงใบที่พิมพ์เสร็จแล้วเลย */
export const justPaid = (paidAt: string | null) => !!paidAt && Date.now() - Date.parse(paidAt) < 10 * 60_000;

const paidTime = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

/**
 * เครื่องพิมพ์จิ้งจอกของร้าน: กระดาษสรุปคำสั่งซื้อเลื่อนออกจากปากเครื่องหลังจ่ายเงิน
 *   ใช้ที่: /account/orders/[id], /payment (payment-status.tsx) และหน้าสถานะเติมเกม/LINE/Discord (order-receipt.tsx)
 *   CSS ล้วน ไม่มี JavaScript ไม่มีรูปให้โหลด · สีทุกจุดผสมจากสีธีมที่ร้านเปิดใช้ (receipt-printer.module.css)
 *   เป็นใบสรุปบนหน้าเว็บ ไม่ใช่เอกสารบัญชี ใบเสร็จ/ใบกำกับภาษี PDF อยู่ที่ /account/receipts ตามเดิม
 */
export function ReceiptPrinter({
    order,
    storeName,
    printing = false,
}: {
    order: PrintableOrder;
    storeName: string;
    /** true = เล่นแอนิเมชันพิมพ์ 1 รอบ */
    printing?: boolean;
}) {
    if (!canPrint(order)) return null;
    return (
        <section aria-label="ใบสรุปคำสั่งซื้อ" className={css.printer} data-printing={printing || undefined}>
            <div className={css.machine} aria-hidden="true">
                {/* หูและหางจิ้งจอก (อยู่หลังตัวเครื่อง) */}
                <svg viewBox="0 0 320 84" className={css.fox}>
                    <path
                        className={css.tail}
                        d="M262 84C300 82 318 58 304 20c-3-8 3-14 8-18-26 2-50 22-52 48-1 13 0 24 2 34Z"
                    />
                    <path className={css.tailTip} d="M304 20c-3-8 3-14 8-18-17 1-33 10-43 23 10-3 24-4 35-5Z" />
                    <path className={css.ear} d="M42 84 52 20c1-8 9-10 15-5l55 50v19Z" />
                    <path className={css.ear} d="M238 84 228 20c-1-8-9-10-15-5l-55 50v19Z" />
                    <path className={css.earIn} d="m60 74 6-38c0-3 3-4 6-2l33 32Z" />
                    <path className={css.earIn} d="m220 74-6-38c0-3-3-4-6-2l-33 32Z" />
                </svg>
                <div className={css.body}>
                    <div className={css.screen}>
                        <svg viewBox="0 0 64 24" className={css.face}>
                            <g className={css.eyesOpen}>
                                <rect x="10" y="5" width="8" height="14" rx="4" />
                                <rect x="46" y="5" width="8" height="14" rx="4" />
                            </g>
                            <path className={css.eyesHappy} d="M7 15q7-10 14 0M43 15q7-10 14 0" />
                            <path className={css.nose} d="M29 15h6l-3 4Z" />
                        </svg>
                        <span className={css.status}>
                            <span className={css.busy}>กำลังพิมพ์…</span>
                            <span className={css.done}>พิมพ์เสร็จแล้ว</span>
                        </span>
                    </div>
                    <p className={css.brand}>
                        <span>{storeName}</span>
                        <i />
                    </p>
                    <div className={css.slot} />
                </div>
            </div>

            <div className={css.feed}>
                <div className={css.paper}>
                    <p className={css.title}>ขอบคุณที่อุดหนุน</p>
                    <p className={css.meta}>
                        <span>{order.order_no}</span>
                        <span>{paidTime(order.paid_at!)}</span>
                    </p>
                    <ul className={css.items}>
                        {order.items.map((i) => {
                            const Icon = ICONS[i.group] ?? AppWindow;
                            return (
                                <li key={i.id}>
                                    <span className={css.icon}>
                                        <Icon aria-hidden="true" />
                                    </span>
                                    <span className={css.name}>
                                        {i.variant.product.name}
                                        <small>
                                            {i.variant.name} × {i.quantity}
                                        </small>
                                    </span>
                                    <span className={css.price}>{formatTHB(i.unit_price_satang * i.quantity)}</span>
                                </li>
                            );
                        })}
                    </ul>
                    {order.discount_satang > 0 && (
                        <dl className={css.sums}>
                            <dt>ยอดสินค้า</dt>
                            <dd>{formatTHB(order.subtotal_satang)}</dd>
                            <dt>ส่วนลด</dt>
                            <dd>-{formatTHB(order.discount_satang)}</dd>
                        </dl>
                    )}
                    <div className={css.total}>
                        <p>
                            <small>ยอดชำระ</small>
                            <b>{formatTHB(order.amount_satang)}</b>
                        </p>
                        <span className={css.stamp} data-refunded={order.status === "refunded" || undefined}>
                            {order.status === "refunded" && order.credit_refunded_satang ? "คืนเครดิตแล้ว" : STAMPS[order.status]}
                        </span>
                    </div>
                    <p className={css.note}>ใบสรุปคำสั่งซื้อ ไม่ใช่ใบกำกับภาษี</p>
                </div>
            </div>
        </section>
    );
}
