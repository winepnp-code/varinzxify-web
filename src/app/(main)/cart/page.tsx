import type { Metadata } from "next";
import Link from "next/link";

import CartFix from "@/components/features/cart/cart-fix";
import CartLines from "@/components/features/cart/cart-lines";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getCart } from "@/lib/cart";
import { cartLineBlocked } from "@/lib/cart-blocked";
import { demoMode } from "@/lib/data";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "ตะกร้าสินค้า", robots: { index: false } };

export default async function CartPage() {
    const cart = demoMode ? null : await getCart();

    return (
        <div className="container-page max-w-3xl pb-10">
            <PageTitle title="ตะกร้าสินค้า" />
            {!cart?.lines.length ? (
                <EmptyState
                    title="ตะกร้ายังว่าง"
                    hint="เลือกแพ็กเกจที่ชอบแล้วกดใส่ตะกร้าได้เลย"
                    action={{ href: "/products", label: "เลือกซื้อสินค้า" }}
                />
            ) : (
                <div className="flex flex-col gap-6">
                    <CartLines
                        lines={cart.lines.map((l) => ({
                            id: l.id,
                            quantity: l.quantity,
                            player_uid: l.player_uid,
                            player_server: l.player_server,
                            upgrade_from: l.upgrade_license_no,
                            quantityLimit: l.variant.delivery_mode === "provider" || l.font_upgrade_from ? 1 : 10,
                            name: l.variant.product.name,
                            slug: l.variant.product.slug,
                            variant: l.variant.name,
                            unit_price_satang: l.variant.sale_price_satang,
                            unavailable: !l.variant.active || l.variant.product.status !== "active",
                            stock_left: l.stock_left,
                        }))}
                    />
                    <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-5">
                        {/* โปรร้านฟอนต์: จับคู่/ซื้อครบ N ฟอนต์ ← API cart font_deal (คิดในฐานข้อมูล) */}
                        {cart.font_deal && (
                            <>
                                <div className="flex justify-between text-sm text-muted-foreground">
                                    <span>ราคาสินค้า</span>
                                    <span className="tabular-nums">{formatTHB(cart.subtotal_satang)}</span>
                                </div>
                                {cart.font_deal.applied.map((d) => (
                                    <div key={d.deal_id} className="flex justify-between gap-3 text-sm text-success">
                                        <span>
                                            🎉 {d.title}
                                            {d.times > 1 && ` × ${d.times}`}
                                        </span>
                                        <span className="tabular-nums">-{formatTHB(d.saving_satang)}</span>
                                    </div>
                                ))}
                            </>
                        )}
                        <div className="flex justify-between text-lg">
                            <span>ยอดรวม</span>
                            <b>{formatTHB(cart.subtotal_satang - (cart.font_deal?.discount_satang ?? 0))}</b>
                        </div>
                        <p className="text-sm text-muted-foreground">ส่วนลดสมาชิก VIP และคูปองคำนวณในขั้นตอนชำระเงิน</p>
                        {cart.lines.some(cartLineBlocked) ? (
                            <CartFix
                                lines={cart.lines.filter(cartLineBlocked).map((l) => ({
                                    id: l.id,
                                    left: l.variant.active && l.variant.product.status === "active" ? (l.stock_left ?? 0) : 0,
                                }))}
                                allGone={cart.lines.every((l) => cartLineBlocked(l) && !l.stock_left)}
                            />
                        ) : (
                            <Link href="/checkout" className={buttonVariants({ size: "lg" })}>
                                ดำเนินการสั่งซื้อ
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
