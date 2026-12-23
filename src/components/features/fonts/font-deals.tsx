"use client";

import { Gift } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { FontDeal } from "@api/modules/fonts";

import { PromoClock, useStillRunning } from "./promo-clock";

/**
 * โปรร้านฟอนต์ (จับคู่ / ซื้อครบ N ฟอนต์ ราคาพิเศษ) ← API fonts/home + fonts/items/:slug (ตาราง font_deals)
 *   ใช้ที่หน้า /fonts (font-store.tsx) และหน้าฟอนต์ /fonts/[slug] เท่านั้น
 *   โปรที่มีวันจบ แสดงนับถอยหลัง (promo-clock.tsx) และหายไปเองเมื่อหมดเวลา
 *   ส่วนลดคิดอัตโนมัติในตะกร้า/ตอนสั่งซื้อ (ฐานข้อมูล font_deal_discount) ลูกค้าไม่ต้องกรอกโค้ด
 */
const pastel = ["bg-pastel-pink", "bg-pastel-lavender", "bg-pastel-mint", "bg-pastel-peach", "bg-pastel-sky"];

const thaiDate = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" });

/** ข้อความราคาโปร เช่น "2 ฟอนต์ ฿199" หรือ "ลด 20%" */
export function dealPrice(d: FontDeal) {
    return d.deal_price_satang != null
        ? `${d.qty} ฟอนต์ ${formatTHB(d.deal_price_satang)}`
        : `ลด ${d.discount_percent}%`;
}

export function FontDeals({ deals: all, compact = false }: { deals: FontDeal[]; compact?: boolean }) {
    // ตัดโปรที่หมดเวลาระหว่างเปิดหน้าค้างไว้ออก
    const deals = useStillRunning(all);
    if (!deals.length) return null;
    return (
        <section aria-labelledby="font-deals">
            <h2 id="font-deals" className={cn("mb-4 flex items-center gap-2", compact ? "text-xl" : "text-2xl sm:text-[1.7rem]")}>
                <Gift className="size-5 text-primary" aria-hidden="true" />
                {compact ? "ฟอนต์นี้ร่วมโปร" : "โปรโมชั่นร้านฟอนต์"}
            </h2>
            {/* หน้าร้าน = เลื่อนแนวนอน · หน้าฟอนต์ (คอลัมน์แคบ) = เรียงลงมา */}
            <div className={cn(compact ? "flex flex-col gap-3" : "-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2")}>
                {deals.map((d, i) => (
                    <article
                        key={d.id}
                        className={cn(
                            "flex shrink-0 snap-start flex-col gap-2 rounded-2xl border border-border p-5",
                            compact ? "w-full" : "w-64",
                            pastel[i % pastel.length],
                        )}
                    >
                        <p className="text-xs font-medium text-muted-foreground">
                            {d.qty === 2 ? "💞 จับคู่" : `🛍️ ซื้อครบ ${d.qty} ฟอนต์`} · {d.tier_name}
                        </p>
                        <p className="text-2xl font-bold text-primary">{dealPrice(d)}</p>
                        {d.ends_at && <PromoClock endsAt={d.ends_at} className="self-start" />}
                        <p className="font-semibold">{d.title}</p>
                        {d.description && <p className="text-sm text-muted-foreground">{d.description}</p>}
                        <p className="mt-auto text-xs text-muted-foreground">
                            เลือกฟอนต์คนละตัว สิทธิ์ {d.tier_name} ใส่ตะกร้าครบ {d.qty} ตัว ลดให้อัตโนมัติ
                            {d.ends_at && ` · ถึง ${thaiDate(d.ends_at)}`}
                        </p>
                    </article>
                ))}
            </div>
        </section>
    );
}
