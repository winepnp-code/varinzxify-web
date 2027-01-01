"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { checkout, previewCoupon } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
import { checkoutInput } from "@/lib/validators/forms";

type Form = z.input<typeof checkoutInput>;
/** short = ยอดกระเป๋าไม่พอ (ไม่เลือกให้อัตโนมัติ + แสดงลิงก์เติมเงิน) ← app/(main)/checkout/page.tsx */
export type Method = {
    value: "promptpay" | "truemoney" | "bank_transfer" | "wallet";
    label: string;
    hint: string;
    short?: boolean;
};

export default function CheckoutForm({
    defaultEmail,
    methods,
    gameTest = false,
    couponsEnabled,
    lines,
    subtotal,
    couponBase,
    fontDeal = null,
    usableStars = null,
}: {
    defaultEmail: string;
    methods: Method[];
    gameTest?: boolean;
    couponsEnabled: boolean;
    lines: { id: string; name: string; quantity: number; total: number }[];
    /** ยอดหลังหักโปรร้านฟอนต์แล้ว */
    subtotal: number;
    /** ยอดส่วนที่คูปองลดได้ (ไม่รวมสินค้า wePAY) */
    couponBase: number;
    /** โปรร้านฟอนต์ที่ใช้ (แสดงเป็นบรรทัดส่วนลด) */
    fontDeal?: { discount_satang: number; applied: { title: string; times: number }[] } | null;
    /** ดาวที่ใช้ลดตะกร้านี้ได้ (1 ดาว = 1 บาท) · null หรือ 0 = ไม่แสดง */
    usableStars?: { stars: number; discount_satang: number } | null;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
    const [useStars, setUseStars] = useState(false);
    const [couponMsg, setCouponMsg] = useState<string | null>(null);
    // คีย์ idempotency ต่อการเปิดฟอร์มหนึ่งครั้ง: กดยืนยันซ้ำไม่สร้างคำสั่งซื้อซ้ำ
    const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

    const {
        register,
        handleSubmit,
        watch,
        getValues,
        formState: { errors },
    } = useForm<Form>({
        resolver: zodResolver(checkoutInput),
        defaultValues: {
            email: defaultEmail,
            // เลือกช่องทางที่จ่ายได้จริงให้ก่อน (กระเป๋ายอดไม่พอ = ข้าม) กันกดยืนยันแล้วเจอ error
            payment_method: (methods.find((m) => !m.short) ?? methods[0])?.value,
            coupon_code: "",
            idempotency_key: idempotencyKey,
            accept_terms: false as unknown as true,
        },
    });
    const method = watch("payment_method");
    const starDiscount = usableStars?.discount_satang ?? 0;

    async function applyCoupon() {
        const code = getValues("coupon_code")?.trim();
        if (!code) return;
        setCouponMsg(null);
        // API คิดส่วนลดจากตะกร้าจริง ด้วยกติกาเดียวกับตอนตัดเงิน
        const res = await previewCoupon({ code });
        if (res.ok && res.data.valid) setCoupon({ code, discount: res.data.discount_satang });
        else {
            setCoupon(null);
            setCouponMsg(res.ok ? "ใช้คูปองนี้ไม่ได้" : res.message);
        }
    }

    const onSubmit = (data: Form) =>
        start(async () => {
            const res = await checkout({
                ...data,
                // ดาวกับคูปองใช้ได้อย่างใดอย่างหนึ่ง
                coupon_code: useStars ? "" : data.coupon_code,
                use_stars: useStars,
                idempotency_key: idempotencyKey,
            });
            if (!res.ok) {
                // จ่ายด้วยยอดเงินไม่ผ่าน คำสั่งซื้อถูกยกเลิก: ใช้คีย์ใหม่เพื่อเลือกช่องทางอื่นได้
                if (data.payment_method === "wallet") setIdempotencyKey(crypto.randomUUID());
                return void toast.error("สั่งซื้อไม่สำเร็จ", { description: res.message });
            }
            router.push(res.data.redirect);
        });

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1.3fr_1fr]" noValidate>
            <div className="flex flex-col gap-6">
                {/* data-guide = จุดที่คู่มือ "พาไปดู" ชี้ (src/content/guides/customer/) */}
                <section className="flex flex-col gap-2" data-guide="checkout.email">
                    <Label htmlFor="email">อีเมลสำหรับรับสินค้าและใบเสร็จ</Label>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        {...register("email")}
                        aria-invalid={Boolean(errors.email)}
                    />
                    <FieldError>{errors.email?.message}</FieldError>
                </section>

                <fieldset className="flex flex-col gap-2" data-guide="checkout.payment">
                    <legend className="mb-2 font-medium">ช่องทางชำระเงิน</legend>
                    {methods.map((m) => (
                        <label
                            key={m.value}
                            className={cn(
                                "flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                                method === m.value ? "border-primary bg-secondary/60" : "border-border bg-card",
                            )}
                        >
                            <input
                                type="radio"
                                value={m.value}
                                {...register("payment_method")}
                                className="size-4 accent-[var(--primary)]"
                            />
                            <span className="flex flex-1 flex-col">
                                <span className="font-medium">{m.label}</span>
                                <span className={cn("text-sm", m.short ? "text-warning" : "text-muted-foreground")}>
                                    {m.hint}
                                </span>
                            </span>
                            {m.short && (
                                <Link
                                    href="/account/wallet/topup"
                                    className="shrink-0 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/20"
                                >
                                    เติมเงิน
                                </Link>
                            )}
                        </label>
                    ))}
                    {!gameTest && !methods.some((m) => m.value === "bank_transfer") && (
                        <p className="text-xs text-muted-foreground">โอนผ่านธนาคาร (แนบสลิป) ใช้ได้เมื่อเข้าสู่ระบบ</p>
                    )}
                </fieldset>

                {usableStars && usableStars.stars > 0 && (
                    <label
                        className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                            useStars ? "border-primary bg-secondary/60" : "border-border bg-card",
                        )}
                    >
                        <input
                            type="checkbox"
                            checked={useStars}
                            onChange={(e) => setUseStars(e.target.checked)}
                            className="size-4 accent-[var(--primary)]"
                        />
                        <Star className="size-5 shrink-0 fill-current text-primary" aria-hidden="true" />
                        <span className="flex flex-1 flex-col">
                            <span className="font-medium">
                                ใช้ {usableStars.stars} ดาว ลด {formatTHB(usableStars.discount_satang)}
                            </span>
                            <span className="text-sm text-muted-foreground">ใช้พร้อมคูปองไม่ได้</span>
                        </span>
                    </label>
                )}

                {couponsEnabled && couponBase > 0 && !useStars && (
                    <section className="flex flex-col gap-2" data-guide="checkout.coupon">
                        <Label htmlFor="coupon">คูปองส่วนลด</Label>
                        <div className="flex gap-2">
                            <Input
                                id="coupon"
                                autoCapitalize="characters"
                                {...register("coupon_code")}
                                placeholder="กรอกโค้ด"
                            />
                            <Button type="button" variant="outline" onClick={applyCoupon}>
                                ใช้คูปอง
                            </Button>
                        </div>
                        {coupon && (
                            <p className="text-sm text-success" role="status">
                                ใช้คูปอง {coupon.code} ลด {formatTHB(coupon.discount)}
                            </p>
                        )}
                        <FieldError>{couponMsg}</FieldError>
                        {couponBase < subtotal && (
                            <p className="text-xs text-muted-foreground">
                                คูปองไม่ลดเติมเกม เติมเงินมือถือ บัตร และจ่ายบิล
                            </p>
                        )}
                    </section>
                )}
            </div>

            <aside className="flex h-fit flex-col gap-3 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-24">
                <h2 className="text-lg">สรุปคำสั่งซื้อ</h2>
                <ul className="flex flex-col gap-2 text-sm">
                    {lines.map((l) => (
                        <li key={l.id} className="flex justify-between gap-3">
                            <span className="text-muted-foreground">
                                {l.name} × {l.quantity}
                            </span>
                            <span className="tabular-nums">{formatTHB(l.total)}</span>
                        </li>
                    ))}
                </ul>
                {fontDeal?.applied.map((d) => (
                    <div key={d.title} className="flex justify-between gap-3 text-sm text-success">
                        <span>
                            🎉 {d.title}
                            {d.times > 1 && ` × ${d.times}`}
                        </span>
                    </div>
                ))}
                {fontDeal && (
                    <div className="flex justify-between text-sm text-success">
                        <span>ส่วนลดโปรร้านฟอนต์</span>
                        <span>-{formatTHB(fontDeal.discount_satang)}</span>
                    </div>
                )}
                {useStars && starDiscount > 0 && (
                    <div className="flex justify-between text-sm text-success">
                        <span>ใช้ดาว {usableStars?.stars} ดวง</span>
                        <span>-{formatTHB(starDiscount)}</span>
                    </div>
                )}
                {coupon && !useStars && (
                    <div className="flex justify-between text-sm text-success">
                        <span>คูปอง</span>
                        <span>-{formatTHB(coupon.discount)}</span>
                    </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-lg">
                    <span>ยอดชำระ</span>
                    <b className="tabular-nums">{formatTHB(Math.max(0, subtotal - (useStars ? starDiscount : (coupon?.discount ?? 0))))}</b>
                </div>
                <p className="text-xs text-muted-foreground">
                    ยอดสุดท้ายคำนวณที่ระบบ (รวมส่วนลด VIP) · สินค้าถูกจองไว้ระหว่างรอชำระ (ดูเวลาที่เหลือในหน้าถัดไป)
                </p>
                {/* ยอมรับเงื่อนไขอยู่ติดปุ่มยืนยัน ให้เห็นก่อนกด */}
                <label className="flex items-start gap-3 text-sm">
                    <input
                        type="checkbox"
                        {...register("accept_terms")}
                        className="mt-0.5 size-4 accent-[var(--primary)]"
                    />
                    <span>
                        ยอมรับ{" "}
                        <Link href="/terms" className="text-primary underline-offset-4 hover:underline">
                            เงื่อนไขการใช้บริการ
                        </Link>{" "}
                        และ{" "}
                        <Link href="/privacy" className="text-primary underline-offset-4 hover:underline">
                            นโยบายความเป็นส่วนตัว
                        </Link>
                    </span>
                </label>
                <FieldError>{errors.accept_terms?.message}</FieldError>
                <Button type="submit" size="lg" loading={pending} disabled={!methods.length}>
                    ยืนยันและชำระเงิน
                </Button>
            </aside>
        </form>
    );
}
