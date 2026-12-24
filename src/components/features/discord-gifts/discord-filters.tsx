"use client";

import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";

const SELECT = "h-12 min-w-0 rounded-full border border-input bg-card px-4 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

/** ค้นหา + เลือกธีม + เรียงลำดับ → เปลี่ยน URL ของ /discord-gifts (เลือกแล้วค้นให้เลย) */
export function DiscordFilters({ kind, q, category, sort, categories }: {
    kind?: string; q: string; category?: string; sort: string; categories: { id: string; name: string; items: number }[];
}) {
    const form = useRef<HTMLFormElement>(null);
    const submit = () => form.current?.requestSubmit();
    return (
        <form ref={form} action="/discord-gifts" className="flex flex-wrap gap-2">
            {kind && <input type="hidden" name="kind" value={kind} />}
            <SearchInput name="q" label="ค้นหาของตกแต่ง Discord" placeholder="ค้นหาชื่อไทย อังกฤษ หรือธีม" defaultValue={q} maxLength={100}
                className="min-w-56 flex-1" />
            <Button type="submit" className="h-12 px-6">ค้นหา</Button>
            <select name="category" aria-label="ธีม" defaultValue={category ?? ""} onChange={submit} className={`${SELECT} w-[calc(50%-0.25rem)] sm:w-52`}>
                <option value="">ทุกธีม</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.items})</option>)}
            </select>
            <select name="sort" aria-label="เรียงตาม" defaultValue={sort} onChange={submit} className={`${SELECT} w-[calc(50%-0.25rem)] sm:w-44`}>
                <option value="new">ใหม่ล่าสุด</option>
                <option value="price-asc">ราคาต่ำไปสูง</option>
                <option value="price-desc">ราคาสูงไปต่ำ</option>
                <option value="name">ชื่อ</option>
            </select>
        </form>
    );
}
