"use client";

import { BadgeCheck, Search, ShieldCheck, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/ui/states";
import { familyBg } from "@/lib/fonts";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { FontHome } from "@api/modules/fonts";

import { FontBannerCarousel } from "./font-banner";
import { FontCard } from "./font-card";
import { FontDeals } from "./font-deals";

/**
 * หน้าร้านฟอนต์ /fonts (แบบร้านฟอนต์ไทย: วงกลมเครือ + ค้นหา + ชิปแท็ก + พิมพ์ทีเดียวเปลี่ยนทุกฟอนต์)
 * ข้อมูลทั้งหมดมาครั้งเดียวจาก API GET /fonts/home (varinzxify-api/src/modules/fonts/font.service.ts home)
 * แล้วกรอง/ค้นในเบราว์เซอร์ทันที · เครือ/แท็กที่เลือกเก็บใน URL (?family= &tag=) ให้แชร์ลิงก์ได้
 * แถวพิเศษ (เฉพาะหน้านี้): แบนเนอร์โปรสไลด์ (font-banner.tsx) · โปรโมชั่น (font-deals.tsx) · ฟอนต์แนะนำ (แอดมินติ๊ก) · ขายดี (ปักหมุด + ยอดขายจริง)
 */
const NEW = "__new";
const HOT = "__hot";
const BUNDLE = "__bundle";
const RAIL_MAX = 10;

/** ขายดี: ที่แอดมินปักหมุดก่อน แล้วเรียงตามยอดขายจริง */
const byBestseller = (a: FontHome["fonts"][number], b: FontHome["fonts"][number]) =>
    Number(b.bestseller) - Number(a.bestseller) || b.sold_count - a.sold_count;

export function FontStore({
    data,
    initial,
}: {
    data: FontHome;
    initial: { family?: string; tag?: string; q?: string };
}) {
    const [family, setFamily] = useState(initial.family ?? "");
    const [tag, setTag] = useState(initial.tag ?? "");
    const [q, setQ] = useState(initial.q ?? "");
    const [text, setText] = useState("");

    // เก็บตัวกรองไว้ใน URL โดยไม่โหลดหน้าใหม่
    function sync(next: { family?: string; tag?: string }) {
        const u = new URL(window.location.href);
        for (const [k, v] of Object.entries(next)) {
            if (v) u.searchParams.set(k, v);
            else u.searchParams.delete(k);
        }
        window.history.replaceState(null, "", u);
    }
    const pickFamily = (slug: string) => {
        const v = slug === family ? "" : slug;
        setFamily(v);
        sync({ family: v });
    };
    const pickTag = (t: string) => {
        setTag(t);
        sync({ tag: t });
    };

    const hasBundles = data.fonts.some((f) => f.is_bundle);
    const chips = [
        { key: "", label: "ทั้งหมด" },
        { key: NEW, label: "มาใหม่" },
        { key: HOT, label: "ขายดี ⭐" },
        ...(hasBundles ? [{ key: BUNDLE, label: "ชุดฟอนต์" }] : []),
        ...data.tags.map((t) => ({ key: t, label: t })),
    ];

    const fonts = useMemo(() => {
        const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        let list = data.fonts.filter((f) => {
            if (family && f.family?.slug !== family) return false;
            if (tag === BUNDLE && !f.is_bundle) return false;
            if (tag && ![NEW, HOT, BUNDLE].includes(tag) && !f.tags.includes(tag)) return false;
            if (!words.length) return true;
            const hay = `${f.name} ${f.family?.name ?? ""} ${f.tags.join(" ")}`.toLowerCase();
            return words.every((w) => hay.includes(w));
        });
        if (tag === NEW) list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
        if (tag === HOT) list = [...list].sort(byBestseller);
        return list;
    }, [data.fonts, family, tag, q]);

    const familyName = data.families.find((f) => f.slug === family)?.name;
    // แถวพิเศษแสดงเฉพาะตอนยังไม่กรอง/ค้น (หน้าแรกของร้านฟอนต์)
    const browsing = !family && !tag && !q.trim();
    const featured = data.fonts.filter((f) => f.featured).slice(0, RAIL_MAX);
    const bestsellers = data.fonts
        .filter((f) => f.bestseller || f.sold_count > 0)
        .sort(byBestseller)
        .slice(0, RAIL_MAX);

    return (
        <div className="container-page flex flex-col gap-8 pb-12 pt-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">Font Store</p>
                    <h1 className="text-3xl sm:text-4xl">ร้านฟอนต์ลายมือ</h1>
                    <p className="text-sm text-muted-foreground">
                        ซื้อแล้วโหลดไฟล์ได้ทันที พร้อมใบรับรองสิทธิ์การใช้งาน (PDF) ตรวจสอบได้ทุกใบ
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                    <Link
                        href="/fonts/license"
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-foreground px-4 py-2 font-medium hover:bg-muted"
                    >
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        ประเภทใบอนุญาต
                    </Link>
                    <Link
                        href="/fonts/verify"
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-foreground px-4 py-2 font-medium hover:bg-muted"
                    >
                        <BadgeCheck className="size-4" aria-hidden="true" />
                        ตรวจสอบใบอนุญาต
                    </Link>
                </div>
            </header>

            {/* แบนเนอร์โปร (สไลด์) แสดงเฉพาะหน้าแรกของร้าน ← font-banner.tsx · ตั้งที่ /admin/r/font_banners */}
            {browsing && <FontBannerCarousel banners={data.banners} />}

            {/* วงกลมเครือ (หมวดประเภทฟอนต์ ตั้งสีได้ที่ /admin/r/categories) */}
            {data.families.length > 0 && (
                <section aria-labelledby="font-families" className="space-y-3">
                    <h2 id="font-families" className="text-xl">
                        เครือฟอนต์
                    </h2>
                    <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
                        {data.families.map((f, i) => (
                            <button
                                key={f.slug}
                                type="button"
                                onClick={() => pickFamily(f.slug)}
                                aria-pressed={family === f.slug}
                                className="flex w-24 shrink-0 flex-col items-center gap-2 text-center"
                            >
                                <span
                                    className={cn(
                                        "relative grid size-20 place-items-center overflow-hidden rounded-full border-[3px] border-foreground transition-transform hover:scale-105",
                                        familyBg(f.color, i),
                                        family === f.slug && "ring-4 ring-primary ring-offset-2 ring-offset-background",
                                    )}
                                >
                                    {f.image_path ? (
                                        <Image
                                            src={publicImageUrl(f.image_path)!}
                                            alt=""
                                            fill
                                            sizes="80px"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <span className="text-2xl font-bold" aria-hidden="true">
                                            {f.name.slice(0, 2)}
                                        </span>
                                    )}
                                </span>
                                <span className="line-clamp-1 text-sm font-semibold">♥ เครือ {f.name}</span>
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => pickFamily("")}
                            aria-pressed={!family}
                            className="flex w-24 shrink-0 flex-col items-center gap-2"
                        >
                            <span
                                className={cn(
                                    "grid size-20 place-items-center rounded-full border-[3px] border-dashed border-foreground text-sm font-semibold",
                                    !family && "ring-4 ring-primary ring-offset-2 ring-offset-background",
                                )}
                            >
                                ดูทั้งหมด
                            </span>
                        </button>
                    </div>
                </section>
            )}

            <section className="space-y-3">
                <label className="flex items-center gap-3 rounded-3xl border-[3px] border-foreground bg-card px-5 py-3 focus-within:ring-2 focus-within:ring-primary">
                    <Search className="size-5 text-muted-foreground" aria-hidden="true" />
                    <span className="sr-only">ค้นหาฟอนต์</span>
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="ค้นหาชื่อฟอนต์ / เครือ / แท็ก…"
                        className="w-full bg-transparent py-1 text-base outline-none placeholder:text-muted-foreground"
                    />
                </label>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="แท็กฟอนต์">
                    {chips.map((c) => (
                        <button
                            key={c.key || "all"}
                            type="button"
                            onClick={() => pickTag(c.key)}
                            aria-pressed={tag === c.key}
                            className={cn(
                                "shrink-0 rounded-2xl border-[3px] border-foreground px-5 py-2 font-semibold transition-colors",
                                tag === c.key ? "bg-foreground text-background" : "bg-card hover:bg-muted",
                            )}
                        >
                            {c.label}
                        </button>
                    ))}
                </div>
            </section>

            {/* พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์ */}
            <section className="relative rounded-[2rem] border-[3px] border-foreground bg-pastel-mint p-5 pt-7">
                <span className="absolute -top-4 left-6 inline-flex -rotate-3 items-center gap-1 rounded-xl border-2 border-foreground bg-pastel-peach px-3 py-1 text-sm font-bold">
                    <Sparkles className="size-4" aria-hidden="true" />
                    พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์!
                </span>
                <label className="sr-only" htmlFor="font-try-all">
                    ทดลองพิมพ์ข้อความ
                </label>
                <input
                    id="font-try-all"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={60}
                    placeholder="ทดลองพิมพ์…"
                    className="w-full rounded-2xl border-[3px] border-foreground bg-card px-5 py-4 text-lg outline-none focus:ring-2 focus:ring-primary"
                />
            </section>

            {browsing && <FontDeals deals={data.deals} />}
            {browsing && featured.length > 0 && <Rail title="⭐ ฟอนต์แนะนำ" fonts={featured} text={text} />}
            {browsing && bestsellers.length > 0 && (
                <Rail title="🔥 ขายดี" fonts={bestsellers} text={text} more={() => pickTag(HOT)} />
            )}

            <section aria-live="polite" className="space-y-4">
                <h2 className="flex items-center gap-3 text-2xl">
                    {familyName ? `ฟอนต์ในเครือ ${familyName}` : "ฟอนต์ทั้งหมด"}
                    <span className="rounded-full bg-foreground px-3 py-0.5 text-sm font-semibold text-background">
                        {fonts.length} ฟอนต์
                    </span>
                </h2>
                {fonts.length ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {fonts.map((f) => (
                            <FontCard key={f.id} font={f} text={text} />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title={data.fonts.length ? "ไม่พบฟอนต์ที่ค้นหา" : "ยังไม่มีฟอนต์ในร้าน"}
                        hint={data.fonts.length ? "ลองคำค้นอื่น หรือเลือก “ดูทั้งหมด”" : "กลับมาดูใหม่เร็วๆ นี้"}
                    />
                )}
            </section>
        </div>
    );
}

/** แถวการ์ดเลื่อนแนวนอน (แนะนำ / ขายดี) · more = ปุ่ม "ดูทั้งหมด" */
function Rail({
    title,
    fonts,
    text,
    more,
}: {
    title: string;
    fonts: FontHome["fonts"];
    text: string;
    more?: () => void;
}) {
    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-2xl">{title}</h2>
                {more && (
                    <button type="button" onClick={more} className="text-sm font-semibold text-primary hover:underline">
                        ดูทั้งหมด
                    </button>
                )}
            </div>
            <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
                {fonts.map((f) => (
                    <FontCard key={f.id} font={f} text={text} className="w-64 shrink-0 snap-start" />
                ))}
            </div>
        </section>
    );
}
