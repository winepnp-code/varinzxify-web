"use client";

import { useSitePath } from "@/lib/use-site-path";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { matchHref, type ResolvedGroup } from "./admin-menu";
import { type CountedGroups, useLateGroups } from "./use-late-groups";

/**
 * แถบแท็บของหน้าที่ทำงานเดียวกัน (เช่น การเงิน = ตรวจสลิป · เติมเงิน)
 * วางครั้งเดียวใน app/admin/layout.tsx เหนือเนื้อหา · ข้อมูลแท็บมาจาก admin-menu.ts (กรองสิทธิ์แล้ว)
 * แสดงเฉพาะหน้าที่เป็นแท็บพอดี (หน้าย่อย เช่น แก้สินค้า /admin/products/123 ไม่แสดง ใช้ปุ่มย้อนกลับแทน)
 */
export default function SectionTabs({ groups: initial, counted }: { groups: ResolvedGroup[]; counted: CountedGroups }) {
    const groups = useLateGroups(initial, counted);
    const pathname = useSitePath();
    const search = useSearchParams();

    let best = 0;
    let current: { tabs: ResolvedGroup["items"][number]["tabs"]; active: string; label: string; ownTabs?: boolean } | null = null;
    for (const g of groups)
        for (const item of g.items)
            for (const t of item.tabs) {
                const score = matchHref(t.href, pathname, search, true);
                if (score > best) {
                    best = score;
                    current = { tabs: item.tabs, active: t.href, label: item.label, ownTabs: item.ownTabs };
                }
            }
    if (!current || current.ownTabs) return null;

    return (
        <nav aria-label={current.label} className="mb-5 flex flex-wrap gap-2">
            {current.tabs.map((t) => (
                <Link
                    key={t.href}
                    href={t.href}
                    aria-current={t.href === current.active ? "page" : undefined}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-input bg-card px-4 py-2 text-sm hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground"
                >
                    {t.label}
                    {t.badge > 0 && (
                        <span
                            className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-destructive-foreground tabular-nums"
                            aria-label={`งานค้าง ${t.badge} รายการ`}
                        >
                            {t.badge > 99 ? "99+" : t.badge}
                        </span>
                    )}
                </Link>
            ))}
        </nav>
    );
}
