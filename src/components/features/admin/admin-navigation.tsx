"use client";

import { ChevronDown, Store } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";

import { matchHref, type ResolvedGroup, type ResolvedItem } from "./admin-menu";
import AdminPageGuide from "./admin-page-guide";
import { type CountedGroups, useLateGroups } from "./use-late-groups";

/** เมนูหลังบ้าน (ข้อมูลจาก admin-menu.ts resolveMenu ← app/admin/layout.tsx) */
export type AdminNavItem = ResolvedItem;
export type AdminNavGroup = ResolvedGroup;

/** href ทั้งหมดที่นับว่าเป็นรายการนี้ (ตัวรายการ + ทุกแท็บ) */
const hrefsOf = (i: AdminNavItem) => [...(i.href ? [i.href] : []), ...i.tabs.map((t) => t.href)];

/** หารายการเมนูที่ตรงกับหน้าที่เปิดอยู่มากที่สุด */
export function findActive(groups: AdminNavGroup[], pathname: string, search: URLSearchParams) {
    let best = 0;
    let item: AdminNavItem | undefined;
    let group: AdminNavGroup | undefined;
    for (const g of groups)
        for (const i of g.items)
            for (const href of hrefsOf(i)) {
                const score = matchHref(href, pathname, search);
                if (score > best) {
                    best = score;
                    item = i;
                    group = g;
                }
            }
    return { item, group };
}

/**
 * หัวหมวดใหญ่ (ใช้ร่วมกันทั้งมือถือและจอใหญ่): แถบพื้นสี + ไอคอนในกล่อง + ตัวหนา
 * ให้ต่างจากหมวดย่อย (AdminNavLinks) ที่เป็นตัวปกติ ไม่มีพื้น และเยื้องเข้าไปหลังเส้นแบ่ง · สีมาจาก token จึงใช้ได้ทุกธีม
 */
const GROUP_HEAD =
    "flex w-full items-center gap-3 rounded-xl bg-secondary px-2.5 py-2 text-left font-display text-base font-semibold text-secondary-foreground";
const SUB_LIST = "ml-[1.6rem] mt-1.5 border-l-2 border-border pl-2.5";

function GroupLabel({ group, here }: { group: AdminNavGroup; here: boolean }) {
    const pending = group.items.some((i) => i.badge > 0);
    return (
        <>
            <span
                className={cn(
                    "relative grid size-8 shrink-0 place-items-center rounded-lg",
                    here ? "bg-primary text-primary-foreground" : "bg-card text-primary",
                )}
            >
                <AppIcon name={group.icon} className="size-4" aria-hidden="true" />
                {pending && (
                    <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-destructive ring-2 ring-card"
                    />
                )}
            </span>
            <span className="flex-1">
                {group.label}
                {pending && <span className="sr-only"> (มีงานค้าง)</span>}
            </span>
        </>
    );
}

/** หมวดย่อย: ลิงก์ในหมวดใหญ่ · หน้าที่เปิดอยู่ = แถบสีหลักทึบ */
export function AdminNavLinks({ items, active }: { items: AdminNavItem[]; active?: AdminNavItem }) {
    return (
        <ul className="space-y-1">
            {items.map((item) =>
                item.soon || !item.href ? (
                    // ระบบอนาคต: แสดงไว้ให้รู้ว่ากำลังมา กดไม่ได้
                    <li key={item.label}>
                        <span
                            aria-disabled="true"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-muted-foreground"
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0" aria-hidden="true" />
                            <span className="flex-1">{item.label}</span>
                            <span className="rounded-full border border-input px-2 text-[11px] leading-5">เร็ว ๆ นี้</span>
                        </span>
                    </li>
                ) : (
                    <li key={item.label}>
                        <Link
                            href={item.href}
                            aria-current={item === active ? "page" : undefined}
                            className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground transition hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary-foreground"
                        >
                            <AppIcon
                                name={item.icon}
                                className="size-4 shrink-0 text-muted-foreground group-aria-[current=page]:text-primary-foreground"
                                aria-hidden="true"
                            />
                            <span className="flex-1">{item.label}</span>
                            {item.badge > 0 && (
                                <span
                                    className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-destructive-foreground tabular-nums"
                                    aria-label={`งานค้าง ${item.badge} รายการ`}
                                >
                                    {item.badge > 99 ? "99+" : item.badge}
                                </span>
                            )}
                        </Link>
                    </li>
                ),
            )}
        </ul>
    );
}

const OPEN_KEY = "vzx-admin-nav-open";
/** กลุ่มที่กางให้ทุกครั้งที่เข้าหลังบ้าน (แอปพรีเมียม / สินค้า wePAY เห็นได้เลย) · ยังกดพับระหว่างใช้งานได้ */
const ALWAYS_OPEN = "สินค้า";

/**
 * หมวดใหญ่พับ/กางได้ (ใช้ทั้งแถบข้างจอใหญ่และเมนูมือถือ) → เปิดมาเห็นหมวดครบในจอเดียว แล้วกดกางดูหมวดย่อย
 * - กลุ่มที่มีหน้าปัจจุบันกางเองเสมอ · กลุ่มที่กางไว้จำใน localStorage (vzx-admin-nav-open)
 * - จุดแดงที่หัวกลุ่ม = มีงานค้างในกลุ่ม (badge จาก admin-menu.ts ← app/admin/layout.tsx)
 */
function GroupList({ groups: initial, counted }: { groups: AdminNavGroup[]; counted: CountedGroups }) {
    const groups = useLateGroups(initial, counted);
    const id = useId();
    const pathname = useSitePath();
    const searchParams = useSearchParams();
    const { item: active, group: activeGroup } = findActive(groups, pathname, searchParams);
    // null = ยังไม่ได้อ่านค่าที่จำไว้ → กางกลุ่มของหน้าปัจจุบัน + กลุ่มสินค้า
    const [open, setOpen] = useState<string[] | null>(null);
    const current = activeGroup?.label;

    // อ่านกลุ่มที่เคยกางไว้หลัง mount (กัน hydration ไม่ตรง) · เปลี่ยนหน้าไปกลุ่มใหม่ → กางกลุ่มนั้นให้
    useEffect(() => {
        setOpen((prev) => {
            let list = prev;
            if (list === null) {
                try {
                    const saved = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "[]");
                    list = Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string") : [];
                } catch {
                    list = []; // ค่าเสีย = เริ่มใหม่
                }
                if (!list.includes(ALWAYS_OPEN)) list = [...list, ALWAYS_OPEN];
            }
            return current && !list.includes(current) ? [...list, current] : list;
        });
    }, [current]);

    const isOpen = (label: string) => (open ? open.includes(label) : label === current || label === ALWAYS_OPEN);
    const toggle = (label: string) => {
        const list = open ?? (current ? [current, ALWAYS_OPEN] : [ALWAYS_OPEN]);
        const next = isOpen(label) ? list.filter((l) => l !== label) : [...list, label];
        setOpen(next);
        try {
            localStorage.setItem(OPEN_KEY, JSON.stringify(next));
        } catch {
            /* ไม่มีที่เก็บ = ไม่จำ */
        }
    };

    return (
        <div className="space-y-2">
            {groups.map((group) => {
                const expanded = isOpen(group.label);
                const panel = `${id}-${group.label}`;
                return (
                    <div key={group.label}>
                        <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={panel}
                            onClick={() => toggle(group.label)}
                            className={cn(
                                GROUP_HEAD,
                                "transition hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-ring",
                            )}
                        >
                            <GroupLabel group={group} here={group === activeGroup} />
                            <ChevronDown
                                className={cn("size-4 shrink-0 transition", expanded && "rotate-180")}
                                aria-hidden="true"
                            />
                        </button>
                        {expanded && (
                            <div id={panel} className={cn(SUB_LIST, "mb-3")}>
                                <AdminNavLinks items={group.items} active={active} />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/**
 * ปุ่มกลับหน้าบ้าน: สีหลักของธีม อยู่ล่างสุดของเมนูเสมอ (ไม่เลื่อนตามรายการ)
 * ใช้ในแถบข้างจอใหญ่ (AdminNavigation) และท้ายเมนูมือถือ (app/admin/layout.tsx → MobileNav footer)
 */
export function BackToStore() {
    return (
        <Link
            href="/"
            className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-primary px-4 font-display text-base font-semibold text-primary-foreground shadow-md transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
            <Store className="size-5" aria-hidden="true" /> กลับหน้าบ้าน
        </Link>
    );
}

/** เมนูมือถือ (ใน Drawer ← components/layout/mobile-nav.tsx) */
export function AdminMobileLinks({ groups, counted }: { groups: AdminNavGroup[]; counted: CountedGroups }) {
    return (
        <nav aria-label="เมนูหลังบ้าน (มือถือ)" className="text-[15px]">
            <GroupList groups={groups} counted={counted} />
        </nav>
    );
}

/** แถบข้างจอใหญ่ (แบบภาพอ้างอิงของเจ้าของ): โลโก้ร้านด้านบน + หมวดเมนู + ปุ่มกลับหน้าบ้านล่างสุด */
export function AdminNavigation({
    groups,
    counted,
    brand,
}: {
    groups: AdminNavGroup[];
    counted: CountedGroups;
    /** ชื่อ + โลโก้ร้าน (settings.store) */
    brand: { name: string; logo: string | null };
}) {
    return (
        <nav aria-label="เมนูหลังบ้าน" className="flex h-full flex-col text-sm">
            <div className="flex items-center gap-1 px-5 pb-4 pt-6">
                <Link
                    href="/admin"
                    aria-label={`หน้าหลักหลังบ้าน ${brand.name}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                >
                    {brand.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- โลโก้ร้านจาก storage (ย่อไว้แล้วตอนอัปโหลด)
                        <img src={brand.logo} alt="" className="size-10 shrink-0 rounded-xl object-contain" />
                    ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary font-display text-lg font-semibold text-primary-foreground">
                            {brand.name.slice(0, 1).toUpperCase()}
                        </span>
                    )}
                    <span className="min-w-0">
                        <span className="block truncate font-display text-lg font-semibold leading-tight">
                            {brand.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">หลังบ้าน</span>
                    </span>
                </Link>
                <AdminPageGuide side="right" />
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4">
                <GroupList groups={groups} counted={counted} />
            </div>

            <div className="border-t border-border p-3">
                <BackToStore />
            </div>
        </nav>
    );
}
