"use client";

import { Check, ImagePlus, Link2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import BannerSizeGuide from "@/components/features/admin/banner-size-guide";
import HeroCarousel, { type HeroSlide } from "@/components/features/home/hero-carousel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { HERO_STYLE_LIST, type HeroStyle, heroLook } from "@/lib/hero-style";
import { cn } from "@/lib/utils";

/**
 * หน้าตั้งค่า "แบนเนอร์หลัก & ข้อความหน้าแรก" (/admin/settings/home_text)
 * - เปิดจาก: app/admin/settings/[key]/page.tsx (key = "home_text")
 * - เลือกแบบแบนเนอร์ 3 แบบ (lib/hero-style.ts) + เล่นอัตโนมัติ/ความเร็ว/ข้อความทับรูป + ข้อความสำรอง
 * - พรีวิวสดใช้ตัวเดียวกับหน้าร้าน (home/hero-carousel.tsx) จากแบนเนอร์ hero ที่มีอยู่จริง
 * - บันทึก: saveSetting("home_text") → API PUT /admin/settings/home_text → หน้าแรก (home/sections.tsx HeroSection)
 */

type Value = {
    hero_title: string;
    hero_subtitle: string;
    hero_style: HeroStyle;
    hero_autoplay: boolean;
    hero_interval: number;
    hero_caption: boolean;
};

export default function HeroBannerEditor({
    value,
    slides,
    sectionOn,
}: {
    value: Record<string, unknown>;
    /** แบนเนอร์ตำแหน่ง hero ที่เปิดอยู่ (เรียงตาม sort) */
    slides: HeroSlide[];
    /** ส่วน "hero" เปิดอยู่ในหน้าจัดลำดับหน้าแรกไหม */
    sectionOn: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const init = (): Value => {
        const look = heroLook(value);
        return {
            hero_title: String(value.hero_title ?? ""),
            hero_subtitle: String(value.hero_subtitle ?? ""),
            hero_style: look.style,
            hero_autoplay: look.autoplay,
            hero_interval: look.interval,
            hero_caption: look.caption,
        };
    };
    const [draft, setDraft] = useState<Value>(init);
    const [saved, setSaved] = useState(draft);
    const set = <K extends keyof Value>(k: K, v: Value[K]) => setDraft((d) => ({ ...d, [k]: v }));
    const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    const slideStyle = draft.hero_style !== "classic";
    // พรีวิว: ยังไม่มีแบนเนอร์ hero → ใช้ข้อความสำรองเป็นสไลด์ตัวอย่าง 1 อัน
    const previewSlides: HeroSlide[] =
        slides.length > 0
            ? slides
            : [
                  {
                      id: "sample",
                      title: draft.hero_title || "หัวข้อแบนเนอร์",
                      subtitle: draft.hero_subtitle,
                      image_path: null,
                      link: null,
                  },
              ];

    const save = () =>
        start(async () => {
            if (toast.result(await saveSetting("home_text", draft), "บันทึกแบนเนอร์หลักแล้ว")) {
                setSaved(draft);
                router.refresh();
            }
        });

    return (
        <div className="flex flex-col gap-6">
            {!sectionOn && (
                <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
                    ส่วนแบนเนอร์หลักปิดอยู่ ลูกค้าจะยังไม่เห็น · เปิดได้ที่{" "}
                    <Link
                        href="/admin/sections"
                        className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                        จัดลำดับหน้าแรก
                    </Link>
                </p>
            )}

            {/* ---------- 1. เลือกแบบ ---------- */}
            <section className="rounded-xl border bg-card p-5 sm:p-6">
                <h2 className="text-base">แบบแบนเนอร์</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    แบบสไลด์ใช้แบนเนอร์ตำแหน่ง Hero ทุกอันที่เปิดอยู่ (มีตอนนี้ {slides.length} อัน) · ขนาดป้ายดูหัวข้อ
                    «ขนาดป้ายแบนเนอร์หลัก» ด้านล่าง
                </p>
                <div role="radiogroup" aria-label="แบบแบนเนอร์" className="mt-4 grid gap-3 sm:grid-cols-3">
                    {HERO_STYLE_LIST.map((s) => {
                        const active = draft.hero_style === s.key;
                        return (
                            <button
                                key={s.key}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => set("hero_style", s.key)}
                                className={cn(
                                    "relative flex flex-col gap-3 rounded-lg border bg-background p-3 text-left transition outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                                    active && "border-primary bg-secondary/40 ring-2 ring-primary/30",
                                )}
                            >
                                {active && (
                                    <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                                        <Check className="size-3" aria-hidden="true" />
                                    </span>
                                )}
                                <StyleSketch style={s.key} />
                                <span>
                                    <span className="block text-sm font-medium">{s.label}</span>
                                    <span className="block text-xs text-muted-foreground">{s.hint}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* ---------- 1.5 ขนาดป้าย + แม่แบบ (banner-size-guide.tsx) ---------- */}
            <BannerSizeGuide />

            {/* ---------- 2. ตัวเลือกของแบบสไลด์ ---------- */}
            {slideStyle && (
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">การเลื่อนสไลด์</h2>
                    <div className="mt-4 flex flex-col gap-3">
                        <Toggle
                            checked={draft.hero_autoplay}
                            onChange={(v) => set("hero_autoplay", v)}
                            title="เลื่อนอัตโนมัติ"
                            hint="หยุดเองเมื่อลูกค้าชี้เมาส์/แตะค้าง หรือตั้ง «ลดการเคลื่อนไหว» ในเครื่อง · มีปุ่มหยุดให้ลูกค้า"
                        />
                        {draft.hero_autoplay && (
                            <label className="flex flex-col gap-2 rounded-lg border bg-background p-4 text-sm">
                                <span className="flex justify-between font-medium">
                                    เปลี่ยนสไลด์ทุก
                                    <span className="text-primary">{draft.hero_interval} วินาที</span>
                                </span>
                                <input
                                    type="range"
                                    min={3}
                                    max={15}
                                    step={1}
                                    value={draft.hero_interval}
                                    onChange={(e) => set("hero_interval", Number(e.target.value))}
                                    className="accent-(--primary)"
                                />
                            </label>
                        )}
                        <Toggle
                            checked={draft.hero_caption}
                            onChange={(v) => set("hero_caption", v)}
                            title="แสดงหัวข้อและปุ่ม «ดูเลย» บนรูป"
                            hint="ปิดได้ถ้ารูปแบนเนอร์มีข้อความในตัวแล้ว (แบนเนอร์ที่ไม่มีรูปจะแสดงข้อความเสมอ)"
                        />
                    </div>
                </section>
            )}

            {/* ---------- 3. ข้อความสำรอง ---------- */}
            <section className="rounded-xl border bg-card p-5 sm:p-6">
                <h2 className="text-base">ข้อความหน้าแรก (สำรอง)</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    ใช้เมื่อยังไม่มีแบนเนอร์ Hero หรือแบนเนอร์เว้นช่องว่าง · ใช้เป็นคำอธิบายร้านตอนแชร์ลิงก์ด้วย
                </p>
                <div className="mt-4 grid gap-4">
                    <label className="grid gap-1.5 text-sm">
                        <span className="font-medium">หัวข้อหลัก</span>
                        <Input
                            value={draft.hero_title}
                            maxLength={80}
                            onChange={(e) => set("hero_title", e.target.value)}
                        />
                    </label>
                    <label className="grid gap-1.5 text-sm">
                        <span className="font-medium">ข้อความรอง</span>
                        <Input
                            value={draft.hero_subtitle}
                            maxLength={160}
                            onChange={(e) => set("hero_subtitle", e.target.value)}
                        />
                    </label>
                </div>
            </section>

            {/* ---------- 4. พรีวิว ---------- */}
            <section className="rounded-xl border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base">พรีวิว (ยังไม่บันทึก)</h2>
                    <Link
                        href="/admin/r/banners"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                        <ImagePlus className="size-4" aria-hidden="true" /> เพิ่ม/แก้รูปแบนเนอร์
                    </Link>
                </div>
                <div className="mt-4 overflow-hidden rounded-xl bg-background py-4">
                    {slideStyle ? (
                        <div className={draft.hero_style === "fullwidth" ? "px-4" : undefined}>
                            <HeroCarousel
                                key={draft.hero_style}
                                slides={previewSlides}
                                variant={draft.hero_style === "carousel" ? "carousel" : "fullwidth"}
                                autoplay={draft.hero_autoplay}
                                interval={draft.hero_interval}
                                caption={draft.hero_caption}
                                preview
                            />
                        </div>
                    ) : (
                        <div className="mx-4 rounded-[1.5rem] bg-pastel-pink p-6">
                            <p className="font-display text-2xl">{slides[0]?.title || draft.hero_title}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {slides[0]?.subtitle || draft.hero_subtitle}
                            </p>
                            <span className="mt-3 inline-flex rounded-full bg-primary px-4 py-1.5 text-sm text-primary-foreground">
                                เลือกซื้อเลย
                            </span>
                        </div>
                    )}
                </div>
                {/* ลิงก์ของแต่ละแบนเนอร์ → กดไปแก้ที่ฟอร์มแบนเนอร์ (admin/resource-form.tsx) */}
                {slides.length > 0 && (
                    <div className="mt-5">
                        <h3 className="text-sm font-medium">ลิงก์เมื่อกดแบนเนอร์ (ไม่บังคับ)</h3>
                        <ul className="mt-2 divide-y rounded-lg border">
                            {slides.map((s) => (
                                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                    <span className="min-w-0">
                                        <span className="block truncate font-medium">{s.title}</span>
                                        <span className="block truncate text-xs text-muted-foreground">
                                            {s.link ?? "ไม่ได้ใส่ลิงก์"}
                                        </span>
                                    </span>
                                    <Link
                                        href={`/admin/r/banners/${s.id}`}
                                        aria-label={`${s.link ? "แก้ลิงก์" : "ใส่ลิงก์"} ${s.title}`}
                                        className="inline-flex shrink-0 items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
                                    >
                                        <Link2 className="size-4" aria-hidden="true" />
                                        {s.link ? "แก้ลิงก์" : "ใส่ลิงก์"}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            <div className="sticky bottom-4 z-10 flex justify-end">
                <Button onClick={save} loading={pending} disabled={!dirty} className="shadow-lg">
                    {dirty ? "บันทึก" : "บันทึกแล้ว"}
                </Button>
            </div>
        </div>
    );
}

/** ภาพร่างเล็กของแต่ละแบบ (ให้เห็นหน้าตาก่อนเลือก) */
function StyleSketch({ style }: { style: HeroStyle }) {
    const frame = "flex h-20 items-center gap-1.5 overflow-hidden rounded-md bg-muted p-2";
    if (style === "classic")
        return (
            <span className={frame} aria-hidden="true">
                <span className="flex flex-1 flex-col gap-1">
                    <span className="h-2 w-4/5 rounded bg-foreground/40" />
                    <span className="h-1.5 w-3/5 rounded bg-foreground/20" />
                    <span className="mt-1 h-3 w-1/3 rounded-full bg-primary" />
                </span>
                <span className="h-full flex-1 rounded bg-pastel-lavender" />
            </span>
        );
    if (style === "carousel")
        return (
            <span className={cn(frame, "flex-col justify-center")} aria-hidden="true">
                <span className="flex h-12 w-full items-center gap-1">
                    <span className="h-10 w-3 rounded-r bg-pastel-mint opacity-50" />
                    <span className="h-full flex-1 rounded bg-pastel-pink" />
                    <span className="h-10 w-3 rounded-l bg-pastel-sky opacity-50" />
                </span>
                <span className="flex gap-0.5">
                    <span className="h-1 w-3 rounded-full bg-primary" />
                    <span className="size-1 rounded-full bg-foreground/25" />
                    <span className="size-1 rounded-full bg-foreground/25" />
                </span>
            </span>
        );
    return (
        <span className={cn(frame, "flex-col justify-center")} aria-hidden="true">
            <span className="h-12 w-full rounded bg-pastel-peach" />
            <span className="flex gap-0.5">
                <span className="h-1 w-3 rounded-full bg-primary" />
                <span className="size-1 rounded-full bg-foreground/25" />
                <span className="size-1 rounded-full bg-foreground/25" />
            </span>
        </span>
    );
}

/** สวิตช์เปิด/ปิด (แบบเดียวกับ ui-editor.tsx) */
function Toggle({
    checked,
    onChange,
    title,
    hint,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    title: string;
    hint: string;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border bg-background p-4">
            <span>
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
            <input
                type="checkbox"
                role="switch"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className="relative h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/60 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
            />
        </label>
    );
}
