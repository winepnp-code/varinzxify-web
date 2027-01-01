import { notFound } from "next/navigation";

import { cancelOrder, cancelPaidOrderForm, checkFeelFreePay, confirmFontEmailSent, deliverForm, refundForm, resendReceipt, reviewSlip, slipImageUrl } from "@/app/actions/admin";
import { ORDER_STATUS } from "@/components/features/account/order-list";
import { ActionButton, ActionForm, SlipViewer } from "@/components/features/admin/controls";
import { AdminHeader, dt, StatusBadge, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { playerRef } from "@/lib/player-ref";

type Order = {
    id: string;
    order_no: string;
    status: string;
    email: string;
    amount_satang: number;
    subtotal_satang: number;
    discount_satang: number;
    payment_method: string;
    created_at: string;
    paid_at: string | null;
    reserved_until: string | null;
    customer: { customer_code: string; display_name: string | null } | null;
    user_id: string | null;
    items: {
        id: string;
        quantity: number;
        unit_price_satang: number;
        unit_cost_satang: number | null;
        player_uid: string | null;
        player_server?: string | null;
        game_delivery?: {
            status: string;
            attempts: number;
            provider_reference: string | null;
            review_reason: string | null;
        } | null;
        delivered_at: string | null;
        delivery_note: string | null;
        delivery_mode_snapshot: string | null;
        variant: { name: string; delivery_mode: string; product: { name: string; kind: string } };
    }[];
    payments: {
        id: string;
        method: string;
        provider: string;
        status: string;
        amount_satang: number;
        created_at: string;
        slips: {
            id: string;
            status: string;
            storage_path: string;
            auto_verified: boolean;
            review_reason: string | null;
            created_at: string;
        }[];
    }[];
    history: { from_status: string | null; to_status: string; note: string | null; created_at: string }[];
};

const NOTE_LABEL: Record<string, string> = {
    preorder: "พรีออเดอร์ · รอของเข้า (เติมสต๊อกแล้วส่งให้อัตโนมัติ)",
    made_to_order: "สั่งทำ · ส่งมอบเมื่อทำเสร็จ",
    awaiting_stock: "ของหมด · รอสต๊อก",
    font_email_sent: "ส่งฟอนต์ทางอีเมลแล้ว",
    font_license_issued: "ออกใบอนุญาตฟอนต์แล้ว (ลูกค้าโหลดเองที่คลังฟอนต์)",
    refunded: "ยกเลิก · คืนเครดิตแล้ว",
    discord_gift_pending: "กำลังจัดส่ง Discord Gift",
    discord_gift_sent: "ส่ง Discord Gift แล้ว",
    discord_gift_refunded: "คืนเงิน Discord Gift แล้ว",
};

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const actor = await requireStaff("orders.manage");
    const o = (await adminApi.order(id).catch(() => null)) as Order | null;
    if (!o) notFound();
    const canPay = actor.permissions.has("payments.manage");
    // จ่ายแล้วแต่ร้านไม่พร้อมส่ง: ยกเลิกรายการที่ยังไม่ส่ง + คืนเครดิต (งานส่งอัตโนมัติจัดการที่คิวของมันเอง)
    const unsent = o.items.filter((it) => !it.delivered_at && it.delivery_note !== "refunded");
    const cancellable =
        ["paid", "processing"].includes(o.status) &&
        unsent.length > 0 &&
        unsent.every((it) => it.delivery_mode_snapshot !== "provider");
    return (
        <div className="max-w-6xl">
            <AdminHeader
                title={`คำสั่งซื้อ ${o.order_no}`}
                subtitle={`${o.email}${o.customer ? ` · ${o.customer.customer_code}` : " · ไม่ได้เข้าสู่ระบบ"} · สร้าง ${dt(o.created_at)}`}
                actions={
                    <>
                        <StatusBadge value={o.status} label={ORDER_STATUS[o.status]?.label} />
                        {o.status === "pending" && (
                            <ActionButton
                                action={cancelOrder.bind(null, o.id)}
                                label="ยกเลิกและคืนสต๊อก"
                                confirm="ยืนยันยกเลิก"
                            />
                        )}
                        {o.paid_at && (
                            <ActionButton
                                action={resendReceipt.bind(null, o.id)}
                                label="ส่งใบเสร็จอีกครั้ง"
                                done="ส่งอีเมลแล้ว"
                            />
                        )}
                    </>
                }
            />

            <section className="mb-6 rounded-2xl border border-border bg-card shadow-sm p-5">
                <h2 className="mb-3 text-lg">รายการสินค้า</h2>
                <ul className="divide-y divide-border">
                    {o.items.map((it) => (
                        <li key={it.id} className="flex flex-col gap-3 py-3">
                            <div className="flex flex-wrap justify-between gap-2 text-sm">
                                <span>
                                    {it.variant.product.name} · {it.variant.name} × {it.quantity}
                                    {playerRef(it.player_uid) && ` · ${playerRef(it.player_uid)}`}
                                    {it.player_server && ` · เซิร์ฟเวอร์ ${it.player_server}`}
                                </span>
                                <span>
                                    {thb(it.unit_price_satang * it.quantity)}{" "}
                                    {it.unit_cost_satang !== null && (
                                        <span className="text-xs text-muted-foreground">
                                            (ทุน {thb(it.unit_cost_satang * it.quantity)})
                                        </span>
                                    )}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {it.delivered_at
                                    ? `ส่งมอบแล้ว ${dt(it.delivered_at)}`
                                    : it.delivery_note === "refunded"
                                      ? "ไม่ได้ส่งมอบ"
                                    : o.paid_at
                                      ? "รอส่งมอบ"
                                      : "ยังไม่ชำระ"}
                                {it.delivery_note && (
                                    <span className="ms-2 rounded-full bg-pastel-lavender px-2 py-0.5 font-medium text-accent-foreground">
                                        {NOTE_LABEL[it.delivery_note] ?? it.delivery_note}
                                    </span>
                                )}
                            </p>
                            {it.game_delivery && (
                                <p className="break-all text-xs text-muted-foreground">
                                    {it.game_delivery.review_reason ??
                                        (it.game_delivery.status === "succeeded" ? "เติมเกมสำเร็จ" : "อยู่ในคิวเติมเกม")}
                                    {it.game_delivery.provider_reference && ` · ${it.game_delivery.provider_reference}`}
                                </p>
                            )}
                            {o.paid_at && !it.delivered_at && ["paid", "processing"].includes(o.status)
                                && it.delivery_note !== "refunded" && it.variant.product.kind === "font" && it.delivery_mode_snapshot === "manual" && (
                                    <div className="space-y-2 text-sm">
                                        <p>ส่งฟอนต์ถึง <a href={`mailto:${encodeURIComponent(o.email)}`} className="text-primary hover:underline">{o.email}</a></p>
                                        <p>กำหนดส่ง {dt(new Date(Date.parse(o.paid_at) + 86_400_000).toISOString())}</p>
                                        <ActionButton action={confirmFontEmailSent.bind(null, it.id, o.id)}
                                            label="บันทึกว่าส่งอีเมลแล้ว" confirm="ยืนยันว่าได้ส่งฟอนต์ให้ลูกค้าแล้ว" done="บันทึกการส่งแล้ว" />
                                    </div>
                                )}
                            {o.paid_at &&
                                !it.delivered_at &&
                                !it.game_delivery &&
                                it.delivery_note !== "refunded" &&
                                ["paid", "processing"].includes(o.status) &&
                                it.variant.product.kind !== "font" &&
                                it.delivery_mode_snapshot !== "provider" &&
                                actor.permissions.has("inventory.manage") && (
                                    <ActionForm
                                        action={deliverForm.bind(null, it.id, o.id)}
                                        submit="ส่งมอบให้ลูกค้า"
                                        done="ส่งมอบแล้ว ลูกค้าได้รับแจ้งเตือน"
                                        fields={[
                                            {
                                                name: "secret",
                                                label: "ข้อมูลบัญชี/โค้ด (เข้ารหัสก่อนบันทึก)",
                                                type: "textarea",
                                                required: true,
                                            },
                                        ]}
                                    />
                                )}
                        </li>
                    ))}
                </ul>
                <dl className="mt-3 grid grid-cols-2 gap-1 border-t border-border pt-3 text-sm">
                    <dt className="text-muted-foreground">ยอดสินค้า</dt>
                    <dd className="text-right">{thb(o.subtotal_satang)}</dd>
                    <dt className="text-muted-foreground">ส่วนลด</dt>
                    <dd className="text-right">−{thb(o.discount_satang)}</dd>
                    <dt className="font-medium">ยอดชำระ</dt>
                    <dd className="text-right font-medium">{thb(o.amount_satang)}</dd>
                </dl>
            </section>

            {cancellable && (
                <section className="mb-6 rounded-2xl border border-border bg-card shadow-sm p-5">
                    <h2 className="mb-1 text-lg">ไม่พร้อมส่ง</h2>
                    {o.user_id ? (
                        <>
                            <p className="mb-3 text-sm text-muted-foreground">
                                {unsent.length < o.items.length
                                    ? `ยกเลิก ${unsent.length} รายการที่ยังไม่ได้ส่ง และคืนเครดิตตามสัดส่วนที่ลูกค้าจ่ายจริง`
                                    : `ยกเลิกทั้งคำสั่งซื้อ และคืนเครดิต ${thb(o.amount_satang)} เข้ากระเป๋าลูกค้า`}{" "}
                                ระบบแจ้งลูกค้าให้ทันทีว่าไม่สามารถโอนคืนได้
                            </p>
                            <div className="max-w-sm">
                                <ActionForm
                                    action={cancelPaidOrderForm.bind(null, o.id)}
                                    submit="ยกเลิกและคืนเครดิต"
                                    done="ยกเลิกแล้ว และแจ้งลูกค้าแล้ว"
                                    fields={[
                                        {
                                            name: "reason",
                                            label: "เหตุผลที่ลูกค้าจะเห็น (ไม่ใส่ก็ได้)",
                                            placeholder: "เช่น ของหมดจากผู้ผลิต",
                                        },
                                    ]}
                                />
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            ลูกค้าซื้อโดยไม่ได้เข้าสู่ระบบ จึงไม่มีกระเป๋าให้คืนเครดิต ต้องคืนเงินทางช่องทางที่จ่ายมา
                        </p>
                    )}
                </section>
            )}

            <section className="mb-6 rounded-2xl border border-border bg-card shadow-sm p-5">
                <h2 className="mb-3 text-lg">การชำระเงิน</h2>
                {o.payments.length === 0 && <p className="text-sm text-muted-foreground">ยังไม่มีการชำระเงิน</p>}
                {o.payments.map((p) => (
                    <div key={p.id} className="flex flex-col gap-3 border-b border-border py-3 last:border-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm">
                            {p.method} · {p.provider} · {thb(p.amount_satang)} <StatusBadge value={p.status} />{" "}
                            <span className="text-xs text-muted-foreground">{dt(p.created_at)}</span>
                        </p>
                        {p.slips.map((s) => (
                            <div
                                key={s.id}
                                className="flex flex-wrap items-start gap-3 rounded-lg bg-muted/40 p-3 text-sm"
                            >
                                <StatusBadge value={s.status} />
                                <span className="text-xs text-muted-foreground">
                                    {s.auto_verified ? "ตรวจอัตโนมัติ" : "ตรวจโดยแอดมิน"}
                                    {s.review_reason && ` · ${s.review_reason}`}
                                </span>
                                {canPay && <SlipViewer getUrl={slipImageUrl.bind(null, s.storage_path)} />}
                                {canPay && s.status === "pending" && (
                                    <ActionButton
                                        action={reviewSlip.bind(null, s.id, "approve", undefined)}
                                        label="อนุมัติสลิป"
                                        confirm="ยืนยันยอดเข้าแล้ว"
                                        variant="default"
                                        done="ยืนยันชำระเงินแล้ว"
                                    />
                                )}
                            </div>
                        ))}
                        {canPay && p.status === "successful" && p.provider === "feelfreepay" && (
                            <p className="text-sm text-muted-foreground">คืนเงินผ่านระบบ FeelFreePay</p>
                        )}
                        {canPay && p.provider === "feelfreepay" && ["pending", "expired"].includes(p.status) && (
                            <ActionButton
                                action={checkFeelFreePay.bind(null, o.id)}
                                label="ตรวจยอดกับ FeelFreePay"
                                done="ยืนยันยอดชำระแล้ว"
                            />
                        )}
                        {canPay && p.status === "successful" && !["feelfreepay", "wallet"].includes(p.provider) && (
                            <details>
                                <summary className="cursor-pointer text-sm text-primary">คืนเงิน</summary>
                                <div className="mt-3 max-w-sm">
                                    <ActionForm
                                        action={refundForm.bind(null, p.id, o.id)}
                                        submit="คืนเงิน"
                                        done="บันทึกการคืนเงินแล้ว"
                                        fields={[
                                            {
                                                name: "amount",
                                                label: "จำนวน (บาท)",
                                                type: "number",
                                                defaultValue: String(p.amount_satang / 100),
                                                required: true,
                                            },
                                            { name: "reason", label: "เหตุผล", required: true },
                                        ]}
                                    />
                                </div>
                            </details>
                        )}
                    </div>
                ))}
            </section>

            <section className="rounded-2xl border border-border bg-card shadow-sm p-5">
                <h2 className="mb-3 text-lg">ประวัติสถานะ</h2>
                <ol className="flex flex-col gap-2 text-sm">
                    {o.history
                        .sort((a, b) => a.created_at.localeCompare(b.created_at))
                        .map((h, i) => (
                            <li key={i}>
                                <span className="text-muted-foreground">{dt(h.created_at)}</span> ·{" "}
                                {ORDER_STATUS[h.to_status]?.label ?? h.to_status}
                                {h.note && ` — ${h.note}`}
                            </li>
                        ))}
                </ol>
            </section>
        </div>
    );
}
