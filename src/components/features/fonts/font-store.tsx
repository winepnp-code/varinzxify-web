"use client";

import { BadgeCheck, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { familyBg, familyInitials, familyLabel } from "@/lib/fonts";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { FontHome } from "@api/modules/fonts";

import { FontBannerCarousel } from "./font-banner";
import { FontCard } from "./font-card";
import { FontDeals } from "./font-deals";

/**
 * หน้าร้านฟอนต์ /fonts (วงกลมเครือ + ค้นหา + ชิปแท็ก + พิมพ์ทีเดียวเปลี่ยนทุกฟอนต์)
 * หน้าตาใช้ภาษาเดียวกับทั้งร้าน: การ์ดขอบบาง rounded-2xl, ชิปแบบหน้าสินค้า, ช่องค้นหา SearchInput, สีจาก token ธีม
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
    focusSearch,
}: {
    data: FontHome;
    initial: { family?: string; tag?: string; q?: string };
    focusSearch: boolean;
}) {
    const [family, setFamily] = useState(initial.family ?? "");
    const [tag, setTag] = useState(initial.tag ?? "");
    const [q, setQ] = useState(initial.q ?? "");
    const [text, setText] = useState("");
    // ปุ่มค้นหาใน store-search.tsx เข้าจากหน้าอื่นด้วย ?focus=search หรือโฟกัสผ่าน id เมื่ออยู่หน้านี้แล้ว
    const searchInput = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (focusSearch) searchInput.current?.focus();
    }, [focusSearch]);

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
        <div className="container-page flex flex-col gap-8 pb-12">
            {/* หัวหน้าแบบเดียวกับช่องทางอื่น (games/page.tsx): ป้ายเล็กสี primary + หัวข้อ + คำอธิบาย */}
            <header className="flex flex-wrap items-end justify-between gap-4 pt-6">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">Font Store</p>
                    <h1 className="text-3xl">ร้านฟอนต์</h1>
                    <p className="text-sm text-muted-foreground">
                        ทดลองพิมพ์ได้ฟรี ซื้อแล้วโหลดไฟล์ได้ทันที พร้อมใบรับรองสิทธิ์ (PDF) ตรวจสอบได้ทุกใบ
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href="/fonts/license" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5 rounded-full")}>
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        ประเภทใบอนุญาต
                    </Link>
                    <Link href="/fonts/verify" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5 rounded-full")}>
                        <BadgeCheck className="size-4" aria-hidden="true" />
                        ตรวจสอบใบอนุญาต
                    </Link>
                </div>
            </header>

            {/* แบนเนอร์โปร (สไลด์) แสดงเฉพาะหน้าแรกของร้าน ← font-banner.tsx · ตั้งที่ /admin/r/font_banners */}
            {browsing && <FontBannerCarousel banners={data.banners} />}

            {/* เครือฟอนต์ (หมวดประเภทฟอนต์ ตั้งสี/รูปได้ที่ /admin/r/font_families) */}
            {data.families.length > 0 && (
                <section aria-labelledby="font-families">
                    <Heading id="font-families" title="เครือฟอนต์" />
                    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 pt-1">
                        <FamilyButton label="ทั้งหมด" active={!family} onClick={() => pickFamily("")}>
                            <span className="grid size-full place-items-center border-2 border-dashed border-border rounded-full text-xs text-muted-foreground">
                                ทั้งหมด
                            </span>
                        </FamilyButton>
                        {data.families.map((f, i) => (
                            <FamilyButton
                                key={f.slug}
                                label={familyLabel(f.name)}
                                active={family === f.slug}
                                onClick={() => pickFamily(f.slug)}
                                className={familyBg(f.color, i)}
                            >
                                {f.image_path ? (
                                    <Image src={publicImageUrl(f.image_path)!} alt="" fill sizes="72px" className="object-cover" />
                                ) : (
                                    <span className="font-display text-xl font-semibold" aria-hidden="true">
                                        {familyInitials(f.name)}
                                    </span>
                                )}
                            </FamilyButton>
                        ))}
                    </div>
                </section>
            )}

            {/* ค้นหา + แท็ก (ชิปแบบเดียวกับหน้าสินค้า products/product-filters.tsx) */}
            <section className="space-y-3">
                <SearchInput
                    label="ค้นหาฟอนต์"
                    id="catalog-search"
                    ref={searchInput}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="ค้นหาชื่อฟอนต์ เครือ หรือแท็ก"
                />
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="แท็กฟอนต์">
                    {chips.map((c) => (
                        <button
                            key={c.key || "all"}
                            type="button"
                            onClick={() => pickTag(c.key)}
                            aria-pressed={tag === c.key}
                            className={cn(
                                "h-10 shrink-0 rounded-full px-4 text-sm transition-colors",
                                tag === c.key ? "bg-foreground text-background" : "border border-border bg-card hover:bg-muted",
                            )}
                        >
                            {c.label}
                        </button>
                    ))}
                </div>
            </section>

            {/* พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์ */}
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <label htmlFor="font-try-all" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                    <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์
                </label>
                <Input
                    id="font-try-all"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={60}
                    placeholder="พิมพ์ข้อความที่อยากลอง เช่น ชื่อร้าน หรือชื่อเพจ"
                    className="h-12 text-base"
                />
            </section>

            {browsing && <FontDeals deals={data.deals} flashSaleEndsAt={data.flash_sale_ends_at} />}
            {browsing && featured.length > 0 && <Rail title="ฟอนต์แนะนำ" fonts={featured} text={text} />}
            {browsing && bestsellers.length > 0 && (
                <Rail title="ขายดี" fonts={bestsellers} text={text} more={() => pickTag(HOT)} />
            )}

            <section aria-live="polite">
                <Heading
                    title={familyName ? `ฟอนต์ใน${familyLabel(familyName)}` : "ฟอนต์ทั้งหมด"}
                    badge={`${fonts.length} ฟอนต์`}
                />
                {fonts.length ? (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                        {fonts.map((f) => (
                            <FontCard key={f.id} font={f} text={text} />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title={data.fonts.length ? "ไม่พบฟอนต์ที่ค้นหา" : "ยังไม่มีฟอนต์ในร้าน"}
                        hint={data.fonts.length ? "ลองคำค้นอื่น หรือเลือกเครือ “ทั้งหมด”" : "กลับมาดูใหม่เร็ว ๆ นี้"}
                    />
                )}
            </section>
        </div>
    );
}

/** หัวข้อส่วน (ขนาด/ระยะเดียวกับ home/section-heading.tsx) · more = ปุ่ม "ดูทั้งหมด" ในหน้าเดียวกัน */
function Heading({ id, title, badge, more }: { id?: string; title: string; badge?: string; more?: () => void }) {
    return (
        <div className="mb-4 flex items-end justify-between gap-4">
            <h2 id={id} className="flex items-center gap-2.5 text-2xl sm:text-[1.7rem]">
                {title}
                {badge && <Badge tone="neutral">{badge}</Badge>}
            </h2>
            {more && (
                <button
                    type="button"
                    onClick={more}
                    className="flex shrink-0 items-center gap-0.5 rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                    ดูทั้งหมด
                    <ChevronRight className="size-4" aria-hidden="true" />
                </button>
            )}
        </div>
    );
}

/** ปุ่มเครือฟอนต์ (วงกลมสีพาสเทล/รูป + ชื่อ) · เลือกอยู่ = วงแหวนสี primary */
function FamilyButton({
    label,
    active,
    onClick,
    className,
    children,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center"
        >
            <span
                className={cn(
                    "relative grid size-[4.5rem] place-items-center overflow-hidden rounded-full transition-transform group-hover:-translate-y-0.5",
                    active && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                    className,
                )}
            >
                {children}
            </span>
            <span className={cn("line-clamp-1 text-sm", active ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {label}
            </span>
        </button>
    );
}

/** แถวการ์ดเลื่อนแนวนอน (แนะนำ / ขายดี) */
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
        <section>
            <Heading title={title} more={more} />
            {/* relative: ให้ข้อความ sr-only ในการ์ดอยู่ในกรอบเลื่อน ไม่งั้นมือถือเห็นหน้ากว้างเกินจอ แล้วป๊อปอัปบีบหน้าจนเพี้ยน */}
            <div className="relative -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
                {fonts.map((f) => (
                    <FontCard key={f.id} font={f} text={text} className="w-64 shrink-0 snap-start" />
                ))}
            </div>
        </section>
    );
}
