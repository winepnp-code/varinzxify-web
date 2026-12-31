"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { HomeLink } from "@/lib/home-blocks";
import { HOME_BLOCK_LABELS, homeLook, isShowcase, type ResolvedHomeDesign } from "@/lib/home-design";
import { cn } from "@/lib/utils";
import { HOME_ARTS, HOME_DESIGN_BLOCKS, type HomeArt } from "@/lib/validators/home-design";

/**
 * ช่องปรับแต่งหน้าแรกในหลังบ้าน (ใช้ใน home-design-editor.tsx)
 *   HomeHeroFields   → เลือกแบนเนอร์ของร้าน/แบนเนอร์ตัวอย่าง + เลือกภาพ (home_design.hero, hero_art)
 *   HomeBlocksFields → เปิด ซ่อน จัดลำดับส่วนของหน้า รวมหมวดสินค้าของร้านทุกหมวด (home_design.blocks)
 *   HomeTilesFields  → เลือกปุ่มในส่วน "เมนูหมวด" (home_design.tiles)
 * links = หมวดที่เปิดอยู่จริง (lib/home-blocks.ts homeLinks) ชุดเดียวกับที่หน้าร้านใช้ทำลิงก์
 */
type Update = (change: Partial<Omit<ResolvedHomeDesign, "template">>) => void;

const ART_LABELS: Record<HomeArt, string> = {
    giftbox: "กล่องของขวัญแก้ว", foxphone: "จิ้งจอกกับมือถือ", cakestand: "หูฟังบนแท่นเค้ก", cinema: "หนังและซีรีส์",
    music: "ฟังเพลง", work: "งานและ AI", fonts: "ฟอนต์", foxtablet: "จิ้งจอกกับแท็บเล็ต", foxbox: "จิ้งจอกในกล่อง",
    foxlaptop: "จิ้งจอกกับโน้ตบุ๊ก", foxwave: "จิ้งจอกทักทาย", store: "ถุงช้อปปิ้ง", party: "รวมทุกหมวด", games: "เกม",
    foxcrown: "จิ้งจอกสวมมงกุฎ", vip: "สมาชิก VIP", rewards: "สะสมดาว",
};

export function HomeHeroFields({ value, onChange }: { value: ResolvedHomeDesign; onChange: Update }) {
    const art = value.hero_art ?? homeLook(value.template).art;
    return (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4 lg:col-span-2">
            <p className="text-sm font-semibold">แบนเนอร์</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {(
                    [
                        ["banners", "แบนเนอร์ของร้าน (ยังไม่มีให้ใช้ภาพตัวอย่าง)"],
                        ["starter", "แบนเนอร์ตัวอย่างเสมอ"],
                    ] as const
                ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2">
                        <input
                            type="radio"
                            name="home-hero"
                            className="size-4 accent-primary"
                            checked={value.hero === key}
                            onChange={() => onChange({ hero: key })}
                        />
                        {label}
                    </label>
                ))}
            </div>
            <fieldset>
                <legend className="mb-2 text-sm">ภาพตัวอย่างบนแบนเนอร์</legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
                    {HOME_ARTS.map((key) => (
                        <label
                            key={key}
                            className={cn(
                                "grid cursor-pointer content-start gap-1 rounded-xl border bg-muted p-1.5 text-center text-xs focus-within:ring-2 focus-within:ring-ring",
                                art === key ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/70",
                            )}
                        >
                            <input
                                type="radio"
                                name="home-hero-art"
                                className="sr-only"
                                checked={art === key}
                                onChange={() => onChange({ hero_art: key })}
                            />
                            <Image src={`/home-art/${key}.webp`} alt="" width={240} height={180} sizes="140px" className="aspect-[4/3] w-full object-contain" />
                            {ART_LABELS[key]}
                        </label>
                    ))}
                </div>
            </fieldset>
        </div>
    );
}

export function HomeBlocksFields({ value, links, onChange }: { value: ResolvedHomeDesign; links: HomeLink[]; onChange: Update }) {
    const categories = links.filter((link) => link.id.startsWith("cat:"));
    // ร้านแน่น/พาสเทลแบนเนอร์ใหญ่ (store-showcase.tsx) รองรับเฉพาะส่วนชุดนี้ + หมวดของร้าน
    const builtIn = isShowcase(value.template)
        ? (["categories", "apps", "games", "fonts", "quick_actions"] as const)
        : HOME_DESIGN_BLOCKS;
    return (
        <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-semibold">เปิด ซ่อน และจัดลำดับบล็อก</p>
            <p className="mt-1 mb-2 text-xs text-muted-foreground">วางหมวดสินค้าของร้านได้ทุกหมวด แต่ละหมวดจะแสดงเป็นชั้นสินค้าของตัวเอง</p>
            <OrderList
                value={value.blocks}
                max={30}
                options={[
                    ...builtIn.map((id) => ({ id, label: HOME_BLOCK_LABELS[id] })),
                    ...categories.map(({ id, label }) => ({ id, label: `หมวด ${label}` })),
                ]}
                onChange={(blocks) => onChange({ blocks })}
            />
        </div>
    );
}

export function HomeTilesFields({
    value,
    links,
    defaults,
    onChange,
}: {
    value: ResolvedHomeDesign;
    links: HomeLink[];
    defaults: string[];
    onChange: Update;
}) {
    return (
        <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">ปุ่มในเมนูหมวด</p>
                {value.tiles && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => onChange({ tiles: undefined })}>
                        ใช้ชุดเริ่มต้น
                    </Button>
                )}
            </div>
            <p className="mt-1 mb-2 text-xs text-muted-foreground">แสดงเฉพาะหมวดและช่องทางที่ร้านเปิดอยู่ กดแล้วไปหน้าของหมวดนั้น</p>
            <OrderList
                value={value.tiles ?? defaults}
                max={24}
                name="ปุ่ม"
                options={links.map(({ id, label }) => ({ id, label }))}
                onChange={(tiles) => onChange({ tiles: tiles as ResolvedHomeDesign["tiles"] })}
            />
        </div>
    );
}

/** รายการติ๊กเลือก + เลื่อนขึ้นลง: ที่เลือกไว้อยู่บนตามลำดับ ที่เหลืออยู่ล่าง */
function OrderList({
    value,
    options,
    max,
    name = "",
    onChange,
}: {
    value: string[];
    options: { id: string; label: string }[];
    max: number;
    /** คำนำหน้าชื่อปุ่ม ให้โปรแกรมอ่านจอแยก 2 รายการที่มีชื่อหมวดเหมือนกันได้ */
    name?: string;
    onChange: (value: string[]) => void;
}) {
    // หมวดที่ลบ/ปิดไปแล้วไม่แสดง และจะหลุดจากค่าที่บันทึกเมื่อแก้รายการครั้งถัดไป
    const chosen = value.filter((id) => options.some((option) => option.id === id));
    const rows = [
        ...chosen.flatMap((id) => options.find((option) => option.id === id) ?? []),
        ...options.filter((option) => !chosen.includes(option.id)),
    ];
    function move(index: number, step: -1 | 1) {
        const next = [...chosen];
        [next[index], next[index + step]] = [next[index + step]!, next[index]!];
        onChange(next);
    }
    return (
        <ol className="max-h-[26rem] divide-y divide-border overflow-y-auto">
            {rows.map(({ id, label }) => {
                const index = chosen.indexOf(id);
                return (
                    <li key={id} className="flex items-center justify-between gap-2 py-1">
                        <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                className="size-4 shrink-0 accent-primary"
                                aria-label={name ? `${name} ${label}` : undefined}
                                checked={index >= 0}
                                disabled={index < 0 && chosen.length >= max}
                                onChange={(event) =>
                                    onChange(event.target.checked ? [...chosen, id] : chosen.filter((item) => item !== id))
                                }
                            />
                            <span className="min-w-0 break-words">{label}</span>
                        </label>
                        {index >= 0 && (
                            <>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    aria-label={`เลื่อน${name}${label}ขึ้น`}
                                    disabled={index === 0}
                                    onClick={() => move(index, -1)}
                                >
                                    <ArrowUp />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    aria-label={`เลื่อน${name}${label}ลง`}
                                    disabled={index === chosen.length - 1}
                                    onClick={() => move(index, 1)}
                                >
                                    <ArrowDown />
                                </Button>
                            </>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
