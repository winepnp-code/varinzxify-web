"use client";

import { ArrowRight, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { cn } from "@/lib/utils";

/** ข้อมูลการ์ด 1 ใบ (หน้า server เตรียม searchText ไว้ ไม่ต้องส่งเนื้อหาเต็มมาเบราว์เซอร์) */
export type HelpCard = {
    slug: string;
    title: string;
    summary: string;
    topic: string;
    steps: number;
    store: boolean;
    soon: boolean;
    searchText: string;
};

/**
 * ศูนย์คู่มือ: ช่องค้นหา + ชิปหัวข้อ + การ์ด "งานที่อยากทำ"
 * ใช้ที่: app/admin/help/page.tsx (แอดมิน) และ app/(main)/help/page.tsx (ลูกค้า)
 */
export default function HelpCenter({
    cards,
    topics,
    basePath,
    placeholder,
}: {
    cards: HelpCard[];
    topics: { key: string; label: string; icon: string }[];
    /** /admin/help หรือ /help */
    basePath: string;
    placeholder: string;
}) {
    const [query, setQuery] = useState("");
    const [topic, setTopic] = useState<string | null>(null);

    // ค้นหาทุกคำที่พิมพ์ (คั่นด้วยเว้นวรรค) ต้องเจอครบทุกคำ
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched = cards.filter((c) => words.every((w) => c.searchText.includes(w)));
    const shown = topic ? matched.filter((c) => c.topic === topic) : matched;
    const count = (key: string) => matched.filter((c) => c.topic === key).length;
    const iconOf = (key: string) => topics.find((t) => t.key === key)?.icon ?? "book-open";
    const usedTopics = topics.filter((t) => cards.some((c) => c.topic === t.key));

    return (
        <div className="flex flex-col gap-5">
            <label className="relative block" data-guide="help.search">
                <span className="sr-only">ค้นหาคู่มือ</span>
                <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder}
                    className="h-13 w-full rounded-2xl border border-input bg-card ps-12 pe-4 text-base shadow-sm focus-visible:outline-2 focus-visible:outline-ring"
                />
            </label>

            {/* ชิปหัวข้อ: กดซ้ำ = ยกเลิกกรอง · ตัวเลข = จำนวนที่ตรงคำค้น */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="กรองตามหัวข้อ">
                <Chip active={topic === null} onClick={() => setTopic(null)} label="ทั้งหมด" count={matched.length} />
                {usedTopics.map((t) => (
                    <Chip
                        key={t.key}
                        active={topic === t.key}
                        onClick={() => setTopic(topic === t.key ? null : t.key)}
                        label={t.label}
                        icon={t.icon}
                        count={count(t.key)}
                    />
                ))}
            </div>

            {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
                    <SearchX className="size-8" aria-hidden="true" />
                    <p>ไม่พบคู่มือที่ตรงกับ «{query || "หัวข้อนี้"}»</p>
                    <p className="text-sm">ลองใช้คำสั้นลง เช่น สลิป เติมเงิน เคลม</p>
                </div>
            ) : (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {shown.map((c) => (
                        <li key={c.slug}>
                            <Link
                                href={`${basePath}/${c.slug}`}
                                className={cn(
                                    "group flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/60",
                                    c.soon && "opacity-70",
                                )}
                            >
                                <div className="flex items-center gap-2">
                                    <span className="grid size-9 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                                        <AppIcon name={iconOf(c.topic)} className="size-4.5" />
                                    </span>
                                    <span className="flex flex-wrap gap-1">
                                        {c.store && <Tag>จากร้าน</Tag>}
                                        {c.soon && <Tag>เร็ว ๆ นี้</Tag>}
                                    </span>
                                </div>
                                <h3 className="font-medium leading-snug">{c.title}</h3>
                                <p className="line-clamp-2 flex-1 text-sm text-muted-foreground">{c.summary}</p>
                                <p className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{c.steps > 0 ? `${c.steps} ขั้นตอน` : "อ่านสั้น"}</span>
                                    <ArrowRight
                                        className="size-4 text-primary transition-transform group-hover:translate-x-0.5"
                                        aria-hidden="true"
                                    />
                                </p>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function Chip({
    active,
    onClick,
    label,
    icon,
    count,
}: {
    active: boolean;
    onClick: () => void;
    label: string;
    icon?: string;
    count: number;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
            )}
        >
            {icon && <AppIcon name={icon} className="size-4" />}
            {label}
            <span className={cn("text-xs", active ? "opacity-80" : "text-muted-foreground")}>{count}</span>
        </button>
    );
}

function Tag({ children }: { children: string }) {
    return <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-medium">{children}</span>;
}
