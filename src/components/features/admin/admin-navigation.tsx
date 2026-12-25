"use client";

import { ChevronDown, Store } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { cn } from "@/lib/utils";

import { matchHref, type ResolvedGroup, type ResolvedItem } from "./admin-menu";
import AdminPageGuide from "./admin-page-guide";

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

export function AdminNavLinks({ items, active }: { items: AdminNavItem[]; active?: AdminNavItem }) {
    return (
        <ul className="space-y-1">
            {items.map((item) =>
                item.soon || !item.href ? (
                    // ระบบอนาคต: แสดงไว้ให้รู้ว่ากำลังมา กดไม่ได้
                    <li key={item.label}>
                        <span
                            aria-disabled="true"
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-muted-foreground/70"
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0" aria-hidden="true" />
                            <span className="flex-1">{item.label}</span>
                            <span className="rounded-full bg-muted px-2 text-[11px] leading-5">เร็ว ๆ นี้</span>
                        </span>
                    </li>
                ) : (
                    <li key={item.label}>
                        <Link
                            href={item.href}
                            aria-current={item === active ? "page" : undefined}
                            className="group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-muted-foreground transition hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
                        >
                            {/* แถบสีด้านซ้ายของเมนูที่เลือกอยู่ */}
                            <span
                                aria-hidden="true"
                                className="absolute inset-y-1.5 left-0 w-1 scale-y-0 rounded-full bg-primary transition group-aria-[current=page]:scale-y-100"
                            />
                            <AppIcon name={item.icon} className="size-4 shrink-0" aria-hidden="true" />
                            <span className="flex-1">{item.label}</span>
                            {item.badge > 0 && (
                                <span
                                    className="min-w-5 rounded-full bg-destructive/12 px-1.5 text-center text-xs font-semibold leading-5 text-destructive tabular-nums"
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

/** เมนูมือถือ: ทุกกลุ่มเรียงลงมา (ใน Drawer ← components/layout/mobile-nav.tsx) */
export function AdminMobileLinks({ groups }: { groups: AdminNavGroup[] }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { item } = findActive(groups, pathname, searchParams);
    return (
        <nav aria-label="เมนูหลังบ้าน (มือถือ)" className="flex flex-col gap-4 text-sm">
            {groups.map(({ label, icon, items }) => (
                <div key={label}>
                    <p className="flex items-center gap-1.5 px-3 pb-1 text-xs text-muted-foreground">
                        <AppIcon name={icon} className="size-3.5" aria-hidden="true" />
                        {label}
                    </p>
                    <AdminNavLinks items={items} active={item} />
                </div>
            ))}
        </nav>
    );
}

const OPEN_KEY = "vzx-admin-nav-open";
/** กลุ่มที่กางให้ทุกครั้งที่เข้าหลังบ้าน (สินค้าแอปพรีเมียม / สินค้า wePAY เห็นได้เลย) · ยังกดพับระหว่างใช้งานได้ */
const ALWAYS_OPEN = "สินค้า";

/**
 * แถบข้างจอใหญ่ (แบบภาพอ้างอิงของเจ้าของ): โลโก้ร้านด้านบน + กลุ่มเมนูพับ/กางได้ + ลิงก์ไปหน้าร้านด้านล่าง
 * - กลุ่มที่มีหน้าปัจจุบันกางเองเสมอ · กลุ่มที่กางไว้จำใน localStorage (vzx-admin-nav-open)
 * - จุดแดงที่หัวกลุ่ม = มีงานค้างในกลุ่ม (badge จาก admin-menu.ts ← app/admin/layout.tsx)
 */
export function AdminNavigation({
    groups,
    brand,
}: {
    groups: AdminNavGroup[];
    /** ชื่อ + โลโก้ร้าน (settings.store) */
    brand: { name: string; logo: string | null };
}) {
    const pathname = usePathname();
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

            <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
                {groups.map((group) => {
                    const expanded = isOpen(group.label);
                    const pending = group.items.some((i) => i.badge > 0);
                    const here = group === activeGroup;
                    const id = `admin-nav-${group.label}`;
                    return (
                        <div key={group.label}>
                            <button
                                type="button"
                                aria-expanded={expanded}
                                aria-controls={id}
                                onClick={() => toggle(group.label)}
                                className={cn(
                                    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-medium transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
                                    here ? "text-foreground" : "text-muted-foreground",
                                )}
                            >
                                <span
                                    className={cn(
                                        "relative grid size-8 shrink-0 place-items-center rounded-lg",
                                        here ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted",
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
                                <ChevronDown
                                    className={cn("size-4 shrink-0 transition", expanded && "rotate-180")}
                                    aria-hidden="true"
                                />
                            </button>
                            {expanded && (
                                <div id={id} className="ml-[1.6rem] mt-1 border-l border-border pl-2">
                                    <AdminNavLinks items={group.items} active={active} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <Link
                href="/"
                className="m-3 flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
                <Store className="size-4" aria-hidden="true" /> ไปหน้าร้าน
            </Link>
        </nav>
    );
}
