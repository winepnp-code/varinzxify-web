"use client";

import { Check, ShoppingCart, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addToCart } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { FontDetail } from "@api/modules/fonts";

/**
 * เลือกประเภทใบอนุญาต (หน้าฟอนต์ /fonts/[slug]) → ใส่ตะกร้าด้วยระบบเดิม (app/actions/shop.ts addToCart → API POST /cart)
 * 1 การ์ด = 1 แพ็กเกจของสินค้าที่รหัสตรงกับประเภทสิทธิ์ (API fonts/font.service.ts detail → licenses)
 * ต้องเข้าระบบก่อนซื้อ: ใบอนุญาต/ไฟล์ผูกกับบัญชี และโหลดได้ที่ /account/fonts
 */
export function LicensePicker({
    licenses,
    slug,
    signedIn,
}: {
    licenses: FontDetail["licenses"];
    slug: string;
    signedIn: boolean;
}) {
    const router = useRouter();
    const [selected, setSelected] = useState(
        (licenses.find((l) => l.tier.recommended) ?? licenses[0])?.variant_id ?? null,
    );
    const [pending, start] = useTransition();
    const chosen = licenses.find((l) => l.variant_id === selected);
    const loginHref = `/login?next=${encodeURIComponent(`/fonts/${slug}`)}`;

    function buy(goCheckout: boolean) {
        if (!chosen) return void toast.error("กรุณาเลือกประเภทใบอนุญาต");
        if (!signedIn) {
            toast.info("เข้าสู่ระบบก่อนซื้อฟอนต์", {
                description: "ใบอนุญาตและไฟล์ฟอนต์จะอยู่ในคลังฟอนต์ของบัญชีคุณ",
                action: { label: "เข้าสู่ระบบ", onClick: () => router.push(loginHref) },
            });
            return;
        }
        start(async () => {
            const res = await addToCart({ variant_id: chosen.variant_id });
            if (!res.ok) return void toast.error(res.message);
            if (goCheckout) return router.push("/checkout");
            toast.success("ใส่ตะกร้าแล้ว", {
                description: chosen.tier.name,
                action: { label: "ไปที่ตะกร้า", onClick: () => router.push("/cart") },
            });
        });
    }

    if (!licenses.length)
        return (
            <p className="rounded-2xl border-2 border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                ฟอนต์นี้ยังไม่เปิดขายใบอนุญาต ·{" "}
                <Link href="/contact" className="text-primary hover:underline">
                    สอบถามร้าน
                </Link>
            </p>
        );

    return (
        <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-4">
                <legend className="sr-only">เลือกประเภทใบอนุญาต</legend>
                {licenses.map((l) => {
                    const active = l.variant_id === selected;
                    const sale = l.original_price_satang && l.original_price_satang > l.sale_price_satang;
                    return (
                        <label
                            key={l.variant_id}
                            className={cn(
                                "relative flex cursor-pointer items-center gap-4 rounded-[1.75rem] border-[3px] p-5 transition-colors sm:p-6",
                                active
                                    ? "border-destructive bg-pastel-pink"
                                    : "border-border bg-card hover:border-foreground/40",
                            )}
                        >
                            <input
                                type="radio"
                                name="font-license"
                                value={l.variant_id}
                                checked={active}
                                onChange={() => setSelected(l.variant_id)}
                                className="sr-only"
                            />
                            {l.tier.recommended && (
                                <span className="absolute -top-3.5 right-6 inline-flex items-center gap-1 rounded-full border-2 border-foreground bg-pastel-peach px-3 py-0.5 text-sm font-bold">
                                    <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
                                    แนะนำ
                                </span>
                            )}
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <p className="text-lg font-bold">
                                    {l.tier.name} {l.tier.emoji}
                                </p>
                                {l.tier.audience && <p className="text-sm text-muted-foreground">{l.tier.audience}</p>}
                                {l.tier.usage && (
                                    <p className="text-sm">
                                        <b>การใช้งาน:</b> {l.tier.usage}
                                    </p>
                                )}
                                {l.tier.conditions && (
                                    <p className="text-sm">
                                        <b>เงื่อนไข:</b> {l.tier.conditions}
                                    </p>
                                )}
                                <p className="mt-2 flex items-baseline gap-3">
                                    {sale && (
                                        <span className="text-muted-foreground line-through">
                                            {formatTHB(l.original_price_satang!)}
                                        </span>
                                    )}
                                    <span
                                        className={cn(
                                            "text-2xl font-bold",
                                            sale ? "text-destructive" : "text-foreground",
                                        )}
                                    >
                                        {formatTHB(l.sale_price_satang)}
                                    </span>
                                </p>
                            </div>
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "grid size-10 shrink-0 place-items-center rounded-full border-[3px]",
                                    active
                                        ? "border-destructive bg-destructive text-primary-foreground"
                                        : "border-border",
                                )}
                            >
                                {active && <Check className="size-5" strokeWidth={3} />}
                            </span>
                        </label>
                    );
                })}
            </fieldset>
            <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border-[3px] border-foreground bg-card p-3 shadow-lg sm:static sm:shadow-none">
                <div className="min-w-0 flex-1 px-2">
                    <p className="truncate text-sm text-muted-foreground">{chosen?.tier.name}</p>
                    {chosen && <p className="text-xl font-bold">{formatTHB(chosen.sale_price_satang)}</p>}
                </div>
                <Button variant="outline" onClick={() => buy(false)} loading={pending}>
                    {pending ? null : <ShoppingCart aria-hidden="true" />}
                    ใส่ตะกร้า
                </Button>
                <Button onClick={() => buy(true)} disabled={pending}>
                    ซื้อเลย
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                ชำระเงินแล้วโหลดไฟล์ได้ทันทีที่{" "}
                <Link href="/account/fonts" className="text-primary hover:underline">
                    คลังฟอนต์ของฉัน
                </Link>{" "}
                พร้อมใบรับรองสิทธิ์ PDF ·{" "}
                <Link href="/fonts/license" className="text-primary hover:underline">
                    อ่านเงื่อนไขทุกประเภท
                </Link>
            </p>
        </div>
    );
}
