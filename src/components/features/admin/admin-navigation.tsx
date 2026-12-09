"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { Tip } from "@/components/ui/overlay/tooltip";
import { cn } from "@/lib/utils";

export type AdminNavItem = { href: string; icon: string; label: string; badge: number };
export type AdminNavGroup = { label: string; icon: string; items: AdminNavItem[] };

export function AdminNavLinks({ items, activeHref }: { items: AdminNavItem[]; activeHref?: string }) {
    return (
        <ul className="space-y-1">
            {items.map(({ href, icon, label, badge }) => (
                <li key={href}>
                    <Link
                        href={href}
                        aria-current={href === activeHref ? "page" : undefined}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-medium aria-[current=page]:text-primary"
                    >
                        <AppIcon name={icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="flex-1">{label}</span>
                        {badge > 0 && (
                            <span
                                className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-white tabular-nums"
                                aria-label={`งานค้าง ${badge} รายการ`}
                            >
                                {badge > 99 ? "99+" : badge}
                            </span>
                        )}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

export function AdminNavigation({ groups }: { groups: AdminNavGroup[] }) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const route = `${pathname}?${searchParams}`;
    const panelId = useId();
    const [selection, setSelection] = useState<{ route: string; group: string }>();

    let activeHref: string | undefined;
    let activeGroup: AdminNavGroup | undefined;
    let bestMatch = 0;
    for (const group of groups) {
        for (const { href } of group.items) {
            const [path, query] = href.split("?");
            if (pathname !== path && (path === "/admin" || !pathname.startsWith(`${path}/`))) continue;
            if (
                query &&
                !Array.from(new URLSearchParams(query)).every(([key, value]) => searchParams.get(key) === value)
            )
                continue;
            const match = href.length;
            if (match <= bestMatch) continue;
            bestMatch = match;
            activeHref = href;
            activeGroup = group;
        }
    }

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
                {groups.map((group) => (
                    <Tip key={group.label} side="right" content={group.label}>
                        <button
                            type="button"
                            aria-label={group.label}
                            aria-pressed={selected === group}
                            aria-controls={panelId}
                            onClick={() => setSelection({ route, group: group.label })}
                            className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-ring",
                                selected === group
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:bg-muted",
                            )}
                        >
                            <AppIcon name={group.icon} className="size-5" aria-hidden="true" />
                        </button>
                    </Tip>
                ))}
            </div>
            <div id={panelId} className="min-w-0 flex-1 overflow-y-auto p-3">
                {selected && (
                    <>
                        <h2 className="mb-3 px-3 pt-1 font-display text-base font-medium">{selected.label}</h2>
                        <AdminNavLinks items={selected.items} activeHref={activeHref} />
                    </>
                )}
            </div>
        </nav>
    );
}
