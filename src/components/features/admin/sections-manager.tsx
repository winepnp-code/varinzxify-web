"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { Reorder } from "motion/react";
import { useState, useTransition } from "react";

import { saveSections } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { AdminPreview } from "./admin-preview";

const LABELS: Record<string, string> = {
    header: "01 Header / Logo / Navigation",
    announcement: "02 Announcement Bar",
    hero: "03 Hero Banner",
    promo_banner: "04 Promotional Banner",
    quick_actions: "05 Quick Action",
    popular_categories: "06 Popular Categories",
    featured: "07 Featured Products",
    best_sellers: "08 Best Sellers",
    new_arrivals: "09 New Arrivals",
    special_offers: "10 Special Offers",
    vip_membership: "11 VIP Membership",
    star_rewards: "12 Star Rewards",
    reviews: "13 Customer Reviews",
    faq: "14 FAQ",
    contact_footer: "15 Contact & Footer",
    mobile_nav: "16 Mobile Bottom Navigation",
    live_ticker: "แถบวิ่ง LIVE (คนซื้อ/สินค้าใหม่) ใต้ Header",
    shop_stats: "ตัวเลขสถิติร้าน (นับขึ้น)",
    activity_timeline: "ไทม์ไลน์ร้าน",
    clearance: "ของพร้อมส่ง จัดเต็ม (ดันขายของค้างสต๊อก)",
};

type Row = { key: string; enabled: boolean; sort: number };

/** ลากเพื่อจัดลำดับ หรือใช้ปุ่มขึ้น/ลง (รองรับคีย์บอร์ด) */
export default function SectionsManager({
    initial,
    hidden = [],
    redirectLabel,
    replaced = [],
}: {
    initial: Row[];
    hidden?: string[];
    redirectLabel?: string;
    replaced?: string[];
}) {
    const [rows, setRows] = useState(() => [...initial].sort((a, b) => a.sort - b.sort));
    const [pending, start] = useTransition();
    const enabled = (key: string) => rows.some((row) => row.key === key && row.enabled) && !hidden.includes(key);
    const content = rows.filter(
        (row) =>
            row.enabled &&
            !replaced.includes(row.key) &&
            !hidden.includes(row.key) &&
            !["header", "contact_footer", "mobile_nav"].includes(row.key),
    );

    const move = (i: number, d: -1 | 1) =>
        setRows((r) => {
            const next = [...r];
            const j = i + d;
            if (j < 0 || j >= next.length) return r;
            [next[i], next[j]] = [next[j]!, next[i]!];
            return next;
        });

    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
            <Reorder.Group axis="y" values={rows} onReorder={setRows} className="flex flex-col gap-2">
                {rows.map((row, i) => (
                    <Reorder.Item
                        key={row.key}
                        value={row}
                        className="flex cursor-grab items-center gap-3 rounded-2xl border border-border bg-card shadow-sm p-3 active:cursor-grabbing"
                    >
                        <label className="flex flex-1 items-center gap-3 text-sm">
                            <input
                                type="checkbox"
                                disabled={replaced.includes(row.key)}
                                checked={row.enabled}
                                onChange={(e) =>
                                    setRows((r) =>
                                        r.map((x) => (x.key === row.key ? { ...x, enabled: e.target.checked } : x)),
                                    )
                                }
                                className="size-4 accent-[var(--primary)]"
                            />
                            <span className={row.enabled ? "" : "text-muted-foreground line-through"}>
                                {LABELS[row.key] ?? row.key}
                                {replaced.includes(row.key) && (
                                    <span className="ms-2 text-xs text-muted-foreground">ตั้งในเทมเพลต</span>
                                )}
                            </span>
                        </label>
                        <button
                            type="button"
                            aria-label="เลื่อนขึ้น"
                            className="grid size-9 place-items-center rounded-full hover:bg-muted disabled:opacity-30"
                            disabled={i === 0 || replaced.includes(row.key)}
                            onClick={() => move(i, -1)}
                        >
                            <ArrowUp className="size-4" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            aria-label="เลื่อนลง"
                            className="grid size-9 place-items-center rounded-full hover:bg-muted disabled:opacity-30"
                            disabled={i === rows.length - 1 || replaced.includes(row.key)}
                            onClick={() => move(i, 1)}
                        >
                            <ArrowDown className="size-4" aria-hidden="true" />
                        </button>
                    </Reorder.Item>
                ))}
            </Reorder.Group>
            <div className="min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
                <AdminPreview
                    title="พรีวิวลำดับหน้าแรก"
                    caption="แสดงตามลำดับจากบนลงล่าง ส่วนหัว ท้ายเว็บ และแถบมือถืออยู่ตำแหน่งประจำ"
                >
                    {redirectLabel && <p className="text-sm text-muted-foreground">หน้าแรกตั้งให้พาไปที่ {redirectLabel}</p>}
                    <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-3 text-sm">
                        {enabled("header") && <p className="rounded-lg bg-secondary p-2">ส่วนหัว · โลโก้และเมนู</p>}
                        {content.length > 0 ? (
                            <ol className="list-decimal space-y-1 ps-6">
                                {content.map(({ key }) => (
                                    <li key={key} className="rounded-lg bg-muted p-2">
                                        {(LABELS[key] ?? key).replace(/^\d+\s+/, "")}
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p className="p-2 text-muted-foreground">ยังไม่มี Section ที่เปิดแสดง</p>
                        )}
                        {enabled("contact_footer") && (
                            <p className="rounded-lg bg-secondary p-2">ท้ายเว็บ · ช่องทางติดต่อ</p>
                        )}
                        {enabled("mobile_nav") && (
                            <p className="rounded-lg border border-border p-2">เมนูล่าง · แสดงบนมือถือ</p>
                        )}
                    </div>
                </AdminPreview>
            </div>
            <div className="flex items-center gap-3">
                <Button
                    loading={pending}
                    onClick={() =>
                        start(async () => {
                            const res = await saveSections(
                                rows.map((r, i) => ({ key: r.key, enabled: r.enabled, sort: i + 1 })),
                            );
                            toast.result(res, "บันทึกลำดับหน้าแรกแล้ว");
                        })
                    }
                >
                    บันทึก
                </Button>
            </div>
        </div>
    );
}
