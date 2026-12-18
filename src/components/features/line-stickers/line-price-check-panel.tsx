"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { recheckLinePrice } from "@/app/actions/line-stickers";
import { Button, buttonVariants } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { adminApi } from "@/lib/api/endpoints";

import { priceLabels } from "./line-gift-price";

export type PriceChecks = Awaited<ReturnType<typeof adminApi.linePriceChecks>>;
export type PriceCheckSearch = { q: string; kind: "all" | "sticker" | "theme"; filter: "all" | "attention" | "waiting" | "unavailable" };

const statuses: Record<string, string> = { ...priceLabels, pending: "รอตรวจราคา", retry: "รอลองตรวจอีกครั้ง",
    unavailable: "Nethinat ยังไม่ยืนยันสินค้า", running: "กำลังตรวจราคา", priced: "เรทราคาพร้อม" };
const reasons: Record<string, string> = { not_found: "ไม่พบสินค้านี้ในแคตตาล็อก Nethinat", region_locked: "สินค้าจำกัดภูมิภาค",
    provider_retry: "อ่านข้อมูลจาก Nethinat ไม่สำเร็จ" };
const dateTime = new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" });

function checkHref(query: PriceCheckSearch, page: number) {
    return `?${new URLSearchParams({ view: "checks", q: query.q, kind: query.kind, filter: query.filter, page: String(page) })}`;
}

function rateHref(coins: number) {
    return `?view=rates&coins=${coins}#line-rate-${coins}`;
}

export function LinePriceCheckPanel({ data, query, summary = false }: { data: PriceChecks; query: PriceCheckSearch; summary?: boolean }) {
    const router = useRouter();
    const [checking, setChecking] = useState<string | null>(null);
    const items = summary ? [...new Map(data.items.map(item => [item.coins, item])).values()].slice(0, 4) : data.items;
    const lastPage = Math.max(1, Math.ceil(data.total / data.page_size));

    async function checkNow(code: string) {
        if (checking) return;
        setChecking(code);
        try {
            const result = await recheckLinePrice(code);
            if (!result.ok) { toast.error(result.message); return; }
            const { outcome, item } = result.data;
            const label = statuses[item.price_status] ?? "รอตรวจราคา";
            const reason = item.reason ? reasons[item.reason] : item.coins === null ? undefined : `${item.coins} เหรียญ`;
            const title = outcome === "running" ? "กำลังตรวจรายการนี้" : outcome === "recent" ? `ผลตรวจล่าสุด · ${label}` : label;
            if (outcome === "checked" && item.price_status === "retry") toast.error(title, reason ? { description: reason } : undefined);
            else toast.success(title, reason ? { description: reason } : undefined);
            router.refresh();
        } catch {
            toast.error("ตรวจราคาไม่สำเร็จ กรุณาลองอีกครั้ง");
        } finally {
            setChecking(null);
        }
    }

    return <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
                <h2 className="text-lg font-semibold">{summary ? "รายการที่ต้องแก้ราคา" : "คิวตรวจราคา LINE"}</h2>
                {!summary && <p className="mt-1 text-sm text-muted-foreground">ระบบตรวจจำนวนเหรียญกับ Nethinat แล้วเทียบเรทของร้าน</p>}
            </div>
            {summary && <Link href={checkHref(query, 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
                ดูทั้งหมด{data.total > 0 && ` (${data.total})`}
            </Link>}
        </div>
        {!data.configured && <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-sm">
            <p>เชื่อมต่อ Nethinat เพื่อเริ่มตรวจราคาและอัปเดตต้นทุน</p>
            <Link className="text-primary hover:underline" href="/admin/settings?group=system#nethinat">เครดิตและการเชื่อมต่อ</Link>
        </div>}
        {!summary && (
            <form key={`${query.q}:${query.kind}:${query.filter}`} action="/admin/line-stickers" className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
                <input type="hidden" name="view" value="checks" />
                {/* ช่องค้นหามาตรฐาน (ui/input.tsx SearchInput) เหมือนหน้าค้นหาอื่น */}
                <SearchInput name="q" label="ค้นหาชื่อหรือรหัส" placeholder="ค้นหาชื่อหรือรหัส" defaultValue={query.q} maxLength={120} />
                <select name="kind" aria-label="ประเภทสินค้า" defaultValue={query.kind} className="h-10 rounded-md border border-input bg-card px-2 text-sm">
                    <option value="all">ทุกประเภท</option><option value="sticker">สติกเกอร์</option><option value="theme">ธีม</option>
                </select>
                <select name="filter" aria-label="สถานะตรวจราคา" defaultValue={query.filter} className="h-10 rounded-md border border-input bg-card px-2 text-sm">
                    <option value="all">ทุกสถานะ</option><option value="attention">ต้องแก้เรท</option>
                    <option value="waiting">รอระบบตรวจ</option><option value="unavailable">ยังไม่รองรับ</option>
                </select>
                <Button type="submit">ค้นหา</Button>
            </form>
        )}
        {items.length ? <ul className="divide-y divide-border">
            {items.map(item => {
                const needsRate = item.coins !== null && ["awaiting_markup", "awaiting_cost", "price_review"].includes(item.price_status);
                const store = item.kind === "theme" ? "themeshop" : "stickershop";
                const reason = item.reason ? reasons[item.reason] : null;
                return <li key={item.product_code} className="grid gap-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0 break-words">
                        <p className="text-sm font-semibold">{item.name ?? item.product_code}</p>
                        <p className="text-xs text-muted-foreground">{item.kind === "theme" ? "ธีม" : "สติกเกอร์"}{item.name && ` · ${item.product_code}`}{item.coins !== null && ` · ${item.coins} เหรียญ`}</p>
                    </div>
                    <div className="text-sm">
                        <p className="font-medium">{statuses[item.price_status] ?? "รอตรวจราคา"}</p>
                        {reason && <p className="text-xs text-muted-foreground">{reason}</p>}
                        {item.checked_at && <p className="text-xs text-muted-foreground">ตรวจล่าสุด {dateTime.format(new Date(item.checked_at))}</p>}
                        {["pending", "retry", "unavailable"].includes(item.price_status) &&
                            <p className="text-xs text-muted-foreground">เข้าคิวได้ตั้งแต่ {dateTime.format(new Date(item.next_at))}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {needsRate && item.coins !== null && <Link href={rateHref(item.coins)} className={buttonVariants({ size: "sm" })}>
                            {item.price_status === "awaiting_markup" ? "ตั้งยอดบวก" : "ดูเรท"}
                        </Link>}
                        {["pending", "retry"].includes(item.price_status) && <Button type="button" size="sm" variant="outline"
                            loading={checking === item.product_code} disabled={Boolean(checking)} onClick={() => void checkNow(item.product_code)}>ตรวจราคาตอนนี้</Button>}
                        {!summary && item.kind === "sticker" && item.price_status === "priced" && <Link
                            href={`?view=products&product=${item.product_code}`} className={buttonVariants({ variant: "outline", size: "sm" })}>จัดการสินค้า</Link>}
                        {!summary && <a href={`https://store.line.me/${store}/product/${item.product_code}/th`}
                            target="_blank" rel="noreferrer" className={buttonVariants({ variant: "ghost", size: "sm" })}>เปิด LINE STORE</a>}
                    </div>
                </li>;
            })}
        </ul> : <p className="text-sm text-muted-foreground">{summary ? "ไม่พบรายการที่ต้องแก้เรท" : "ไม่พบรายการที่ตรงกับตัวกรอง"}</p>}
        {!summary && lastPage > 1 && <nav aria-label="หน้าคิวตรวจราคา" className="flex flex-wrap items-center justify-center gap-3 text-sm">
            {data.page > 1 && <Link className={buttonVariants({ size: "sm", variant: "outline" })} href={checkHref(query, data.page - 1)}>ก่อนหน้า</Link>}
            <span>หน้า {data.page} / {lastPage} · {data.total} รายการ</span>
            {data.page < lastPage && <Link className={buttonVariants({ size: "sm", variant: "outline" })} href={checkHref(query, data.page + 1)}>ถัดไป</Link>}
        </nav>}
    </section>;
}
