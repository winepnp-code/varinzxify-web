"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AppIcon } from "@/components/ui/app-icon";
import { Popover, PopoverClose, Tip } from "@/components/ui/overlay";
import type { NavItem, NavSection } from "@/lib/store-nav";
import { cn } from "@/lib/utils";

import { isActive } from "./store-drawer-nav";

/**
 * แถบเมนูบนคอม แถวเดียวกับโลโก้ ← site-header.tsx
 *   หน้าสำคัญ = ไอคอน+ชื่อ · หน้าที่เปิดอยู่มีเส้นใต้สี primary
 *   ชื่อโชว์ตามพื้นที่แถบที่เหลือจริง (container query @[38rem] ≈ 5 แท็บ + เพิ่มเติม) ไม่ใช่ตามขนาดจอ
 *   → ล็อกอินแล้วมีปุ่มกระเป๋าเงินเพิ่มทางขวา แถบแคบลง ชื่อจะหลบเหลือไอคอน (ชื่ออยู่ใน Tip) ไม่ล้นทับปุ่มขวา
 *   ที่เหลืออยู่ในปุ่ม "เพิ่มเติม" แบ่งหมวดมีเส้นคั่น · รายการมาจาก lib/store-nav.ts (desktopNav)
 */
export function DesktopNav({ main, more }: { main: NavItem[]; more: NavSection[] }) {
    const path = usePathname();
    const moreActive = more.some((s) => s.items.some((i) => isActive(path, i.href)));
    const tab = (active: boolean) =>
        cn(
            "relative flex h-16 items-center gap-2 whitespace-nowrap px-2.5 text-[15px] transition-colors hover:text-foreground",
            "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full",
            active ? "font-medium text-primary after:bg-primary" : "text-muted-foreground",
        );

    return (
        <nav aria-label="เมนูหลัก" className="@container hidden min-w-0 flex-1 lg:block">
            {/* @container ต้องอยู่ที่ nav (กว้างตาม flex-1) แถวไอคอนอยู่ใน div นี้ */}
            <div className="flex items-center @[38rem]:gap-1">
                {main.map((it) => {
                    const active = isActive(path, it.href);
                    return (
                        <Tip key={it.href} content={it.label} side="bottom">
                            <Link href={it.href} aria-current={active ? "page" : undefined} className={tab(active)}>
                                <AppIcon name={it.icon} className="size-5 shrink-0" />
                                {/* แถบแคบ = ซ่อนชื่อ (ยังอ่านได้ด้วยโปรแกรมอ่านหน้าจอ)
                                not-sr-only ตั้ง white-space: normal → ต้องใส่ whitespace-nowrap ซ้ำ ไม่งั้นชื่อตัด 2 บรรทัด */}
                                <span className="sr-only @[38rem]:not-sr-only @[38rem]:whitespace-nowrap">
                                    {it.label}
                                </span>
                            </Link>
                        </Tip>
                    );
                })}
                {more.length > 0 && (
                    <Popover
                        label="เมนูเพิ่มเติม"
                        align="start"
                        className="max-h-[70vh] w-64 overflow-y-auto p-2"
                        trigger={
                            <button type="button" className={tab(moreActive)}>
                                เพิ่มเติม
                                <ChevronDown className="size-4" aria-hidden="true" />
                            </button>
                        }
                    >
                        <div className="flex flex-col">
                            {more.map((s, i) => (
                                <div key={s.key}>
                                    {i > 0 && <hr className="my-2 border-border" />}
                                    {s.title && (
                                        <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{s.title}</p>
                                    )}
                                    {s.items.map((it) => (
                                        <PopoverClose asChild key={it.href}>
                                            <Link
                                                href={it.href}
                                                aria-current={isActive(path, it.href) ? "page" : undefined}
                                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-medium"
                                            >
                                                <AppIcon
                                                    name={it.icon}
                                                    className="size-5 shrink-0 text-muted-foreground"
                                                />
                                                {it.label}
                                            </Link>
                                        </PopoverClose>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </Popover>
                )}
            </div>
        </nav>
    );
}
