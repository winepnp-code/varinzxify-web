"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { Tip } from "@/components/ui/overlay/tooltip";
import { cn } from "@/lib/utils";

import { matchHref, type ResolvedGroup, type ResolvedItem } from "./admin-menu";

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
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-primary"
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span className="flex-1">{item.label}</span>
                            {item.badge > 0 && (
                                <span
                                    className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-white tabular-nums"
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

/** แถบข้างจอใหญ่: คอลัมน์ไอคอนกลุ่ม + แผงรายการของกลุ่มที่เลือก */
export function AdminNavigation({ groups }: { groups: AdminNavGroup[] }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const route = `${pathname}?${searchParams}`;
    const panelId = useId();
    const [selection, setSelection] = useState<{ route: string; group: string }>();
    const { item: active, group: activeGroup } = findActive(groups, pathname, searchParams);

    const selected =
        groups.find(({ label }) => selection?.route === route && selection.group === label) ?? activeGroup ?? groups[0];

    return (
        <nav aria-label="เมนูหลังบ้าน" className="flex h-full text-sm">
            <div className="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-muted/30 py-3">
                <Link
                    href="/admin"
                    aria-label="หน้าหลักหลังบ้าน varinzxify"
                    className="mb-2 grid size-10 place-items-center rounded-xl bg-primary font-display text-lg font-semibold text-primary-foreground"
                >
                    V
                </Link>
                {groups.map((group) => {
                    // จุดแดงบนไอคอนกลุ่ม = มีงานค้างในกลุ่มนี้
                    const pending = group.items.some((i) => i.badge > 0);
                    return (
                        <Tip key={group.label} side="right" content={group.label}>
                            <button
                                type="button"
                                aria-label={pending ? `${group.label} (มีงานค้าง)` : group.label}
                                aria-pressed={selected === group}
                                aria-controls={panelId}
                                onClick={() => setSelection({ route, group: group.label })}
                                className={cn(
                                    "relative grid size-10 shrink-0 place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring",
                                    selected === group
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:bg-muted",
                                )}
                            >
                                <AppIcon name={group.icon} className="size-5" aria-hidden="true" />
                                {pending && (
                                    <span
                                        aria-hidden="true"
                                        className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive"
                                    />
                                )}
                            </button>
                        </Tip>
                    );
                })}
            </div>
            <div id={panelId} className="min-w-0 flex-1 overflow-y-auto p-3">
                {selected && (
                    <>
                        <h2 className="mb-3 px-3 pt-1 font-display text-base font-medium">{selected.label}</h2>
                        <AdminNavLinks items={selected.items} active={active} />
                    </>
                )}
            </div>
        </nav>
    );
}
