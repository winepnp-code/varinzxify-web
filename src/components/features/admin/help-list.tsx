"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Input } from "@/components/ui/input";

import type { PageGuide } from "./page-guides";

export type HelpEntry = { href: string; label: string; group: string; guide: PageGuide | null };

/** รายการคู่มือ + ช่องค้นหา (ใช้ใน app/admin/help/page.tsx) · ค้นทั้งชื่อหน้า ขั้นตอน และหมายเหตุ */
export default function HelpList({ entries }: { entries: HelpEntry[] }) {
    const [query, setQuery] = useState("");
    const q = query.trim().toLowerCase();
    const shown = entries.filter(({ label, guide }) =>
        !q ? true : [label, ...(guide?.steps ?? []), ...(guide?.notes ?? [])].join(" ").toLowerCase().includes(q),
    );
    const groups = [...new Set(shown.map((e) => e.group))];

    return (
        <div className="space-y-6">
            <label className="relative block">
                <span className="sr-only">ค้นหาคู่มือ</span>
                <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ค้นหา เช่น สลิป, สต๊อก, Telegram"
                    className="ps-9"
                />
            </label>
            {groups.length === 0 && <p className="text-sm text-muted-foreground">ไม่พบหน้าที่ตรงกับคำค้น</p>}
            {groups.map((group) => (
                <section key={group}>
                    <h2 className="mb-2 font-display text-lg">{group}</h2>
                    <div className="grid gap-3 md:grid-cols-2">
                        {shown
                            .filter((e) => e.group === group)
                            .map(({ href, label, guide }) => (
                                <article
                                    key={href}
                                    className="rounded-2xl border border-border bg-card p-4 text-sm shadow-sm"
                                >
                                    <Link href={href} className="font-medium text-primary hover:underline">
                                        {label} →
                                    </Link>
                                    {guide ? (
                                        <>
                                            <ol className="mt-2 list-decimal space-y-1 ps-5 text-muted-foreground">
                                                {guide.steps.map((s) => (
                                                    <li key={s}>{s}</li>
                                                ))}
                                            </ol>
                                            {guide.notes?.map((n) => (
                                                <p key={n} className="mt-2 rounded-lg bg-warning/10 px-2 py-1 text-xs">
                                                    หมายเหตุ: {n}
                                                </p>
                                            ))}
                                        </>
                                    ) : (
                                        <p className="mt-2 text-muted-foreground">เปิดหน้าแล้วดูพรีวิวและคำอธิบายในหน้านั้น</p>
                                    )}
                                </article>
                            ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
