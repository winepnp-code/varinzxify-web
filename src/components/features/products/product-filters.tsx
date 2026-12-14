"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SORTS = [
    { value: "popular", label: "ยอดนิยม" },
    { value: "newest", label: "มาใหม่" },
    { value: "price_asc", label: "ราคาต่ำ–สูง" },
    { value: "price_desc", label: "ราคาสูง–ต่ำ" },
    { value: "rating", label: "คะแนนรีวิว" },
];

/** ค้นหาแบบ debounce 350ms + กรองหมวด + เรียงลำดับ (สถานะอยู่ใน URL — แชร์ลิงก์ได้, กด back ได้) */
export default function ProductFilters({
    categories,
    placeholder = "ค้นหา Netflix, Canva, Spotify…",
}: {
    categories: { slug: string; name: string }[];
    /** ข้อความในช่องค้นหา (หน้าช่องทางขายส่งของตัวเอง → channels/channel-catalog.tsx) */
    placeholder?: string;
}) {
    const router = useRouter();
    const path = usePathname();
    const params = useSearchParams();
    const [q, setQ] = useState(params.get("q") ?? "");
    const [pending, start] = useTransition();
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (params.get("focus") === "search") input.current?.focus();
    }, [params]);

    function push(next: Record<string, string | null>) {
        const u = new URLSearchParams(params);
        u.delete("page");
        u.delete("focus");
        for (const [k, v] of Object.entries(next)) v ? u.set(k, v) : u.delete(k);
        start(() => router.replace(`${path}?${u}`, { scroll: false }));
    }

    useEffect(() => {
        if (q === (params.get("q") ?? "")) return;
        const t = setTimeout(() => push({ q: q.trim() || null }), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    const current = params.get("category");
    return (
        <div className="flex flex-col gap-4" aria-busy={pending}>
            <label className="relative block">
                <span className="sr-only">ค้นหาสินค้า</span>
                <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <Input
                    ref={input}
                    id="catalog-search"
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={placeholder}
                    className="rounded-full ps-12"
                />
            </label>
            <div className="flex flex-wrap items-center gap-2">
                <div
                    className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
                    role="group"
                    aria-label="หมวดหมู่"
                >
                    <Chip active={!current} onClick={() => push({ category: null })}>
                        ทั้งหมด
                    </Chip>
                    {categories.map((c) => (
                        <Chip key={c.slug} active={current === c.slug} onClick={() => push({ category: c.slug })}>
                            {c.name}
                        </Chip>
                    ))}
                </div>
                <label className="ms-auto flex items-center gap-2 text-sm text-muted-foreground">
                    เรียงตาม
                    <select
                        value={params.get("sort") ?? "popular"}
                        onChange={(e) => push({ sort: e.target.value })}
                        className="h-11 rounded-full border border-input bg-card px-4 text-foreground"
                    >
                        {SORTS.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
        </div>
    );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "h-10 shrink-0 rounded-full px-4 text-sm transition-colors",
                active ? "bg-foreground text-background" : "border border-border bg-card hover:bg-muted",
            )}
        >
            {children}
        </button>
    );
}
