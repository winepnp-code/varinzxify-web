"use client";

import { ArrowUpCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addToCart, fontUpgradeOptions } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Sheet, toast } from "@/components/ui/overlay";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
import type { FontUpgradeOption, MyFontLicense } from "@api/modules/fonts";

/**
 * ปุ่ม "อัปเกรดสิทธิ์" ในคลังฟอนต์ (my-fonts.tsx)
 *   เปิดแผง → ดึงตัวเลือก (API GET /fonts/licenses/:id/upgrades) → ใส่ตะกร้าแบบอัปเกรด (POST /cart + upgrade_license_id)
 *   ราคาที่แสดง = ส่วนต่าง ฐานข้อมูลคิดซ้ำตอนสั่งซื้อ (place_order → font_upgrade_price) ไม่เชื่อราคาจากหน้าเว็บ
 */
export function FontUpgrade({ license }: { license: MyFontLicense }) {
    const router = useRouter();
    const [options, setOptions] = useState<FontUpgradeOption[] | null>(null);
    const [picked, setPicked] = useState<string | null>(null);
    const [pending, start] = useTransition();

    function load(open: boolean) {
        if (!open || options) return;
        start(async () => {
            const res = await fontUpgradeOptions(license.id);
            if (!res.ok) return void toast.error(res.message);
            setOptions(res.data);
            setPicked(res.data.find((o) => o.tier.recommended)?.variant_id ?? res.data[0]?.variant_id ?? null);
        });
    }

    function buy() {
        if (!picked) return;
        start(async () => {
            const res = await addToCart({ variant_id: picked, upgrade_license_id: license.id });
            if (!res.ok) return void toast.error(res.message);
            toast.success("ใส่ตะกร้าแล้ว จ่ายแค่ส่วนต่าง");
            router.push("/cart");
        });
    }

    return (
        <Sheet
            side="bottom"
            onOpenChange={load}
            title="อัปเกรดสิทธิ์การใช้งาน"
            description={`ใบ ${license.license_no} · ${license.font.name} · ตอนนี้: ${license.tier.name}`}
            trigger={
                <Button size="sm" variant="outline">
                    <ArrowUpCircle aria-hidden="true" />
                    อัปเกรดสิทธิ์
                </Button>
            }
            footer={
                options?.length ? (
                    <Button className="w-full" onClick={buy} loading={pending} disabled={!picked}>
                        ใส่ตะกร้า (จ่ายเพิ่ม {formatTHB(options.find((o) => o.variant_id === picked)?.upgrade_satang ?? 0)})
                    </Button>
                ) : null
            }
        >
            {!options ? (
                <div className="space-y-3" aria-busy="true">
                    <Skeleton className="h-20 w-full rounded-2xl" />
                    <Skeleton className="h-20 w-full rounded-2xl" />
                </div>
            ) : options.length === 0 ? (
                <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">ใบนี้เป็นสิทธิ์สูงสุดที่ฟอนต์นี้มีขายแล้ว</p>
            ) : (
                <div role="radiogroup" aria-label="ประเภทสิทธิ์ใหม่" className="space-y-3">
                    {options.map((o) => (
                        <button
                            key={o.variant_id}
                            type="button"
                            role="radio"
                            aria-checked={picked === o.variant_id}
                            onClick={() => setPicked(o.variant_id)}
                            className={cn(
                                "w-full space-y-1 rounded-2xl border bg-card p-4 text-start transition-[border-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/50",
                                picked === o.variant_id ? "border-primary shadow-md ring-1 ring-primary" : "border-border hover:border-ring/60",
                            )}
                        >
                            <span className="flex items-center justify-between gap-3 font-semibold">
                                <span>
                                    {o.tier.emoji} {o.tier.name}
                                </span>
                                <span className="shrink-0 text-primary">+{formatTHB(o.upgrade_satang)}</span>
                            </span>
                            {o.tier.usage && (
                                <span className="block text-sm text-muted-foreground">{o.tier.usage}</span>
                            )}
                        </button>
                    ))}
                    <p className="text-xs text-muted-foreground">
                        จ่ายแค่ส่วนต่างจากที่จ่ายไปแล้ว · จ่ายเสร็จได้ใบใหม่ทันที ชื่อผู้ถือสิทธิ์ยกมาจากใบเดิม และใบเดิมจะขึ้นว่า “อัปเกรดแล้ว”
                    </p>
                </div>
            )}
        </Sheet>
    );
}
