"use client";

import { Check, ShoppingCart, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addToCart } from "@/app/actions/shop";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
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
            <p className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                ฟอนต์นี้ยังไม่เปิดขายใบอนุญาต ·{" "}
                <Link href="/contact" className="text-primary hover:underline">
                    สอบถามร้าน
                </Link>
            </p>
        );

    return (
        <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-3">
                <legend className="sr-only">เลือกประเภทใบอนุญาต</legend>
                {licenses.map((l) => {
                    const active = l.variant_id === selected;
                    const sale = l.original_price_satang && l.original_price_satang > l.sale_price_satang;
                    return (
                        <label
                            key={l.variant_id}
                            className={cn(
                                "relative flex cursor-pointer items-center gap-4 rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 sm:p-5",
                                active
                                    ? "border-primary shadow-md ring-1 ring-primary"
                                    : "border-border hover:border-ring/60",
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
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <p className="flex flex-wrap items-center gap-2 font-sans text-base font-bold sm:text-lg">
                                    <span>
                                        {l.tier.name} {l.tier.emoji}
                                    </span>
                                    {l.tier.recommended && (
                                        <Badge tone="peach">
                                            <Star className="size-3 fill-current" aria-hidden="true" />
                                            แนะนำ
                                        </Badge>
                                    )}
                                </p>
                                {l.tier.audience && <p className="text-sm text-muted-foreground">{l.tier.audience}</p>}
                                {l.tier.usage && (
                                    <p className="text-sm">
                                        <span className="font-medium">การใช้งาน:</span> {l.tier.usage}
                                    </p>
                                )}
                                {l.tier.conditions && (
                                    <p className="text-sm">
                                        <span className="font-medium">เงื่อนไข:</span> {l.tier.conditions}
                                    </p>
                                )}
                                <p className="mt-1.5 flex items-baseline gap-2.5">
                                    {sale && (
                                        <span className="text-sm text-muted-foreground line-through">
                                            {formatTHB(l.original_price_satang!)}
                                        </span>
                                    )}
                                    <span
                                        className={cn(
                                            "text-xl font-bold",
                                            active ? "text-primary" : "text-foreground",
                                        )}
                                    >
                                        {formatTHB(l.sale_price_satang)}
                                    </span>
                                </p>
                            </div>
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors",
                                    active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                                )}
                            >
                                {active && <Check className="size-4" strokeWidth={3} />}
                            </span>
                        </label>
                    );
                })}
            </fieldset>
            <div // bottom-24 = อยู่เหนือแถบเมนูล่างของมือถือ (แบบเดียวกับ products/package-picker.tsx)
                className="sticky bottom-24 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur lg:static lg:bg-card lg:shadow-none">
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
