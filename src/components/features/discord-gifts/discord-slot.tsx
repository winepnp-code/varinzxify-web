"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { findDiscordGifts } from "@/app/actions/discord-gifts";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { Loader } from "@/components/ui/loaders/loader";
import { formatTHB } from "@/lib/validators/money";

import { DiscordThumb } from "./discord-art";
import { type DiscordKind, type DiscordProduct, KIND_LABELS } from "./kinds";

/** ช่องเลือกของ 1 หมวดในห้องลองสวม: กดเปิดแล้วค้นหา/เลือกจากรูป เห็นผลบนตัวอย่างทันที */
export function DiscordSlot({ kind, worn, open, onToggle, onPick }: {
    kind: DiscordKind; worn?: DiscordProduct; open: boolean; onToggle: () => void;
    /** null = ไม่ใส่ */
    onPick: (item: DiscordProduct | null) => void;
}) {
    return (
        <div className="rounded-xl border border-border bg-card">
            <button type="button" aria-expanded={open} onClick={onToggle}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/60">
                <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                    {worn && <DiscordThumb key={worn.image_url} kind={kind} image={worn.image_url} />}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted-foreground">{KIND_LABELS[kind]}</span>
                    <span className="block truncate text-sm font-medium">{worn?.name ?? "ไม่ใส่"}</span>
                </span>
                <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {open && <Picker kind={kind} worn={worn} onPick={onPick} />}
        </div>
    );
}

type Found = { key: string; items: DiscordProduct[]; pages: number; error: string };

/** รายการในหมวด โหลดทีละ 24 ชิ้นผ่าน action findDiscordGifts → API GET /discord-gifts */
function Picker({ kind, worn, onPick }: { kind: DiscordKind; worn?: DiscordProduct; onPick: (item: DiscordProduct | null) => void }) {
    const [query, setQuery] = useState({ q: "", page: 1, retry: 0 });
    const [found, setFound] = useState<Found>({ key: "", items: [], pages: 1, error: "" });
    const key = `${query.q}|${query.page}|${query.retry}`;
    const loading = found.key !== key;

    useEffect(() => {
        let live = true; // คำค้นเปลี่ยนแล้ว = ทิ้งผลของคำเดิม
        const timer = setTimeout(async () => {
            const result = await findDiscordGifts({ kind, q: query.q, page: String(query.page) })
                .catch(() => ({ ok: false as const, message: "โหลดรายการไม่ได้ กรุณาลองใหม่" }));
            if (!live) return;
            setFound((old) => {
                const before = query.page > 1 ? old.items : [];
                if (!result.ok) return { key, items: before, pages: old.pages, error: result.message };
                const seen = new Set(before.map((item) => item.sku));
                return { key, items: [...before, ...result.data.products.filter((item) => !seen.has(item.sku))], pages: result.data.total_pages, error: "" };
            });
        }, query.q && query.page === 1 ? 300 : 0);
        return () => { live = false; clearTimeout(timer); };
    }, [kind, query, key]);

    const items = loading && query.page === 1 ? [] : found.items;
    const tile = "flex h-full w-full flex-col gap-1 rounded-lg border border-border p-1.5 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/60 aria-pressed:border-primary aria-pressed:bg-secondary";
    return (
        <div className="space-y-2 border-t border-border p-2">
            <SearchInput label={`ค้นหา${KIND_LABELS[kind]}`} placeholder="ค้นหาชื่อหรือธีม" maxLength={100}
                onChange={(event) => { const q = event.target.value; setQuery({ q, page: 1, retry: 0 }); }} />
            <div className="max-h-72 overflow-y-auto overscroll-contain p-1" aria-busy={loading}>
                <ul className="grid grid-cols-3 gap-2 lg:grid-cols-2" aria-label={`ตัวเลือก${KIND_LABELS[kind]}`}>
                    <li><button type="button" aria-pressed={!worn} onClick={() => onPick(null)} className={`${tile} items-center justify-center text-sm`}>ไม่ใส่</button></li>
                    {items.map((item) => (
                        <li key={item.sku}>
                            <button type="button" aria-pressed={worn?.sku === item.sku} onClick={() => onPick(item)} className={tile}>
                                <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-md bg-muted">
                                    <DiscordThumb kind={kind} image={item.image_url} />
                                </span>
                                <span className="line-clamp-2 text-xs font-medium">{item.name}</span>
                                <span className="mt-auto text-xs tabular-nums text-primary">{formatTHB(item.price_satang)}</span>
                            </button>
                        </li>
                    ))}
                </ul>
                <div className="flex justify-center pt-3 text-sm text-muted-foreground">
                    {loading ? <Loader size="sm" inline />
                        : found.error ? (
                            <p role="alert" className="text-center">{found.error}{" "}
                                <button type="button" className="text-primary hover:underline" onClick={() => setQuery((old) => ({ ...old, retry: old.retry + 1 }))}>ลองใหม่</button>
                            </p>
                        ) : !items.length ? <p>ไม่พบของที่ค้นหา</p>
                        : query.page < found.pages && (
                            <Button type="button" variant="soft" size="sm" onClick={() => setQuery((old) => ({ ...old, page: old.page + 1 }))}>ดูเพิ่ม</Button>
                        )}
                </div>
            </div>
        </div>
    );
}
