"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { checkout, previewCoupon } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import { checkoutInput } from "@/lib/validators/forms";

type Form = z.input<typeof checkoutInput>;
type Method = { value: "promptpay" | "truemoney" | "bank_transfer" | "wallet"; label: string; hint: string };

export default function CheckoutForm({
    defaultEmail,
    methods,
    couponsEnabled,
    lines,
    subtotal,
}: {
    defaultEmail: string;
    methods: Method[];
    couponsEnabled: boolean;
    lines: { id: string; name: string; quantity: number; total: number }[];
    subtotal: number;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [serverError, setServerError] = useState<string | null>(null);
    const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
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
            payment_method: methods[0]?.value,
            coupon_code: "",
            idempotency_key: idempotencyKey,
            accept_terms: false as unknown as true,
        },
    });
    const method = watch("payment_method");

    async function applyCoupon() {
        const code = getValues("coupon_code")?.trim();
        if (!code) return;
        setCouponMsg(null);
        const res = await previewCoupon({ code, subtotal_satang: subtotal });
        if (res.ok && res.data.valid) setCoupon({ code, discount: res.data.discount_satang });
        else {
            setCoupon(null);
            setCouponMsg(res.ok ? "ใช้คูปองนี้ไม่ได้" : res.message);
        }
    }

    const onSubmit = (data: Form) =>
        start(async () => {
            setServerError(null);
            const res = await checkout({ ...data, idempotency_key: idempotencyKey });
            if (!res.ok) {
                // จ่ายด้วยยอดเงินไม่ผ่าน คำสั่งซื้อถูกยกเลิก: ใช้คีย์ใหม่เพื่อเลือกช่องทางอื่นได้
                if (data.payment_method === "wallet") setIdempotencyKey(crypto.randomUUID());
                return setServerError(res.message);
            }
            router.push(res.data.redirect);
        });

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1.3fr_1fr]" noValidate>
            <div className="flex flex-col gap-6">
                <section className="flex flex-col gap-2">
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

                <fieldset className="flex flex-col gap-2">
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
                            <span className="flex flex-col">
                                <span className="font-medium">{m.label}</span>
                                <span className="text-sm text-muted-foreground">{m.hint}</span>
                            </span>
                        </label>
                    ))}
                    {!methods.some((m) => m.value === "bank_transfer") && (
                        <p className="text-xs text-muted-foreground">โอนผ่านธนาคาร (แนบสลิป) ใช้ได้เมื่อเข้าสู่ระบบ</p>
                    )}
                </fieldset>

                {couponsEnabled && (
                    <section className="flex flex-col gap-2">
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
                    </section>
                )}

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
                {coupon && (
                    <div className="flex justify-between text-sm text-success">
                        <span>คูปอง</span>
                        <span>-{formatTHB(coupon.discount)}</span>
                    </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-lg">
                    <span>ยอดชำระ</span>
                    <b className="tabular-nums">{formatTHB(Math.max(0, subtotal - (coupon?.discount ?? 0)))}</b>
                </div>
                <p className="text-xs text-muted-foreground">ยอดสุดท้ายคำนวณที่ระบบ (รวมส่วนลด VIP) · สินค้าถูกจองให้ 15 นาที</p>
                <FieldError>{serverError}</FieldError>
                <Button type="submit" size="lg" disabled={pending || !methods.length}>
                    {pending && <Loader2 className="animate-spin" aria-hidden="true" />}ยืนยันและชำระเงิน
                </Button>
            </aside>
        </form>
    );
}
