import type { Metadata } from "next";
import { redirect } from "next/navigation";

import CheckoutForm, { type Method } from "@/components/features/checkout/checkout-form";
import CheckoutSteps from "@/components/features/checkout/checkout-steps";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getBalance } from "@/lib/account-profile";
import { scanPayApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { demoMode, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import { playerRef } from "@/lib/player-ref";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "สั่งซื้อสินค้า", robots: { index: false } };

export default async function CheckoutPage() {
    const [cart, actor, settings, wallet] = await Promise.all([
        demoMode ? null : getCart(),
        getActor(),
        getSettings(),
        getBalance(),
    ]);
    // ถ้าร้านปิดแพ็กเกจหรือสิทธิ์ฟอนต์หลังใส่ตะกร้า ให้ลูกค้าลบรายการก่อนยืนยันยอด
    if (!demoMode && (!cart?.lines.length || cart.lines.some(({ variant }) => !variant.active || variant.product.status !== "active")))
        redirect("/cart");
    if (settings.maintenance?.orders_paused || settings.maintenance?.enabled)
        return (
            <div className="container-page max-w-xl pb-10">
                <PageTitle title="สั่งซื้อสินค้า" />
                <EmptyState
                    title="งดรับออเดอร์ชั่วคราว"
                    hint={settings.maintenance.orders_message || "กรุณากลับมาใหม่ภายหลัง สินค้าในตะกร้ายังอยู่ครบ"}
                />
            </div>
        );
    const balance =
        actor && !demoMode && isOn(settings.features, "wallet")
            ? wallet
            : null;
    // สแกนพร้อมเพย์แล้วซื้อทันที (ใช้ได้กับเติมเกมด้วย) · ดึงไม่ได้/ร้านปิด = ใช้ช่องทางเดิม
    const scan = balance === null ? null : await scanPayApi.options().catch(() => null);
    const hasProviderItem = cart?.lines.some((line) => line.variant.delivery_mode === "provider");
    // โปรร้านฟอนต์ (จับคู่/ซื้อครบ N ฟอนต์) ← API cart font_deal · ยอดจริงคิดอีกครั้งใน place_order
    const fontDeal = cart?.font_deal ?? null;
    const payable = (cart?.subtotal_satang ?? 0) - (fontDeal?.discount_satang ?? 0);
    // คูปองไม่ลดสินค้า wePAY และสินค้าที่ได้ราคาตัวแทน → ใช้ดูว่าควรแสดงช่องคูปองไหม (ส่วนลดจริง API คิดจากตะกร้า ← coupon_quote)
    const providerTotal = (cart?.lines ?? [])
        .filter((l) => l.variant.delivery_mode === "provider" || l.variant.agent_price)
        .reduce((sum, l) => sum + l.variant.sale_price_satang * l.quantity, 0);

    const scanReady = Boolean(scan?.available && payable <= scan.max_satang);

    const candidates: (Method | false | null | undefined)[] = [
        balance !== null && {
            value: "wallet" as const,
            label: "ยอดเงินในกระเป๋า",
            // ยอดไม่พอ = ไม่เลือกให้เป็นค่าเริ่มต้น + แสดงปุ่มเติมเงิน (ยังเลือกได้ เพราะส่วนลด VIP อาจทำให้พอ ← ระบบคิดยอดสุดท้าย)
            short: balance < payable,
            hint:
                balance >= payable
                    ? `คงเหลือ ${formatTHB(balance)} · ตัดเงินทันที ไม่ต้องรอ`
                    : `คงเหลือ ${formatTHB(balance)} · ยอดไม่พอสำหรับรายการนี้`,
        },
        scanReady && {
            value: "promptpay" as const,
            label: "สแกนพร้อมเพย์",
            hint: "จ่ายจากแอปธนาคาร · ซื้อไม่สำเร็จ เงินเข้ากระเป๋าและแจ้งเตือน",
            scan: true,
        },
        !scanReady &&
            !hasProviderItem &&
            settings.payment_info.promptpay && {
                value: "promptpay" as const,
                label: "PromptPay QR",
                hint: "สแกนจ่ายผ่านแอปธนาคาร",
            },
        !hasProviderItem &&
            settings.payment_info.truemoney && {
                value: "truemoney" as const,
                label: "TrueMoney Wallet",
                hint: "ไปยังแอป TrueMoney",
            },
        !hasProviderItem &&
            settings.payment_info.bank_transfer &&
            actor && { value: "bank_transfer" as const, label: "โอนผ่านธนาคาร", hint: "แนบสลิป รอตรวจสอบ" },
    ];
    const methods = candidates.filter((m): m is Method => Boolean(m));

    return (
        <div className="container-page max-w-4xl pb-10">
            <PageTitle title="สั่งซื้อสินค้า" subtitle="ตรวจสอบรายการและเลือกช่องทางชำระเงิน" />
            <CheckoutSteps current={1} />
            {hasProviderItem && (
                <p className="mb-4 rounded-lg bg-muted p-3 text-sm">
                    ตรวจ UID เซิร์ฟเวอร์ หรือเบอร์มือถือให้ถูกก่อนยืนยัน · {scanReady ? "ตะกร้านี้จ่ายด้วยยอดเงินในกระเป๋าหรือสแกนพร้อมเพย์" : "ตะกร้านี้จ่ายได้ด้วยยอดเงินในกระเป๋าเท่านั้น"}
                </p>
            )}
            <CheckoutForm
                defaultEmail={actor?.email ?? ""}
                methods={methods}
                gameTest={hasProviderItem}
                couponsEnabled={isOn(settings.features, "coupons")}
                lines={(cart?.lines ?? []).map((l) => ({
                    id: l.id,
                    name: [
                        l.variant.product.name,
                        l.variant.name,
                        playerRef(l.player_uid),
                        l.player_server && `เซิร์ฟเวอร์ ${l.player_server}`,
                    ]
                        .filter(Boolean)
                        .join(" · "),
                    quantity: l.quantity,
                    total: l.variant.sale_price_satang * l.quantity,
                }))}
                subtotal={payable}
                couponBase={Math.max(0, payable - providerTotal)}
                fontDeal={fontDeal}
            />
        </div>
    );
}
