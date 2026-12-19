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
 * แถบเมนูบนคอม แถวเดียวกับโลโก้ ← site-header.tsx · รายการมาจาก lib/store-nav.ts (desktopNav)
 *   main = แท็บหน้าสำคัญ (ไอคอน+ชื่อ) · หน้าที่เปิดอยู่มีเส้นใต้สี primary
 *   help = ปุ่ม "ช่วยเหลือ" (ไอคอนหูฟัง) เปิดรายการช่วยเหลือ/ติดต่อเรา
 *   more = ปุ่ม "เพิ่มเติม" แบ่งหมวดมีเส้นคั่น
 *   ชื่อโชว์ตามพื้นที่แถบที่เหลือจริง (container query @[44rem] ≈ 5 แท็บ + 2 ปุ่ม) ไม่ใช่ตามขนาดจอ
 *   → ล็อกอินแล้วมีปุ่มกระเป๋าเงินเพิ่มทางขวา แถบแคบลง ชื่อจะหลบเหลือไอคอน (ชื่ออยู่ใน Tip) ไม่ล้นทับปุ่มขวา
 */
export function DesktopNav({ main, help, more }: { main: NavItem[]; help: NavItem[]; more: NavSection[] }) {
    const path = usePathname();
    const tab = (active: boolean) =>
        cn(
            "relative flex h-16 items-center gap-2 whitespace-nowrap px-2.5 text-[15px] transition-colors hover:text-foreground",
            "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full",
            active ? "font-medium text-primary after:bg-primary" : "text-muted-foreground",
        );
    // แถบแคบ = ซ่อนชื่อ (ยังอ่านได้ด้วยโปรแกรมอ่านหน้าจอ)
    // not-sr-only ตั้ง white-space: normal → ต้องใส่ whitespace-nowrap ซ้ำ ไม่งั้นชื่อตัด 2 บรรทัด
    const label = "sr-only @[44rem]:not-sr-only @[44rem]:whitespace-nowrap";

    return (
        <nav aria-label="เมนูหลัก" className="@container hidden min-w-0 flex-1 lg:block">
            {/* @container ต้องอยู่ที่ nav (กว้างตาม flex-1) แถวไอคอนอยู่ใน div นี้ */}
            <div className="flex items-center @[44rem]:gap-1">
                {main.map((it) => {
                    const active = isActive(path, it.href);
                    return (
                        <Tip key={it.href} content={it.label} side="bottom">
                            <Link href={it.href} aria-current={active ? "page" : undefined} className={tab(active)}>
                                <AppIcon name={it.icon} className="size-5 shrink-0" />
                                <span className={label}>{it.label}</span>
                            </Link>
                        </Tip>
                    );
                })}

                {help.length > 0 && (
                    <NavMenu
                        label="เมนูช่วยเหลือ"
                        sections={[{ key: "help", title: null, items: help }]}
                        trigger={(active) => (
                            <button type="button" className={tab(active)}>
                                <AppIcon name="headphones" className="size-5 shrink-0" />
                                <span className={label}>ช่วยเหลือ</span>
                                <ChevronDown className="size-4" aria-hidden="true" />
                            </button>
                        )}
                    />
                )}

                {more.length > 0 && (
                    <NavMenu
                        label="เมนูเพิ่มเติม"
                        sections={more}
                        trigger={(active) => (
                            <button type="button" className={tab(active)}>
                                เพิ่มเติม
                                <ChevronDown className="size-4" aria-hidden="true" />
                            </button>
                        )}
                    />
                )}
            </div>
        </nav>
    );
}

// ปุ่มเปิดรายการ (Popover ของชุด UI) ใช้ทั้ง "ช่วยเหลือ" และ "เพิ่มเติม"
//   ปุ่มขึ้นสี primary ถ้าหน้าที่เปิดอยู่เป็นหนึ่งในรายการ · หมวดคั่นด้วยเส้น + หัวข้อ (ถ้ามี)
function NavMenu({
    label,
    sections,
    trigger,
}: {
    label: string;
    sections: NavSection[];
    trigger: (active: boolean) => React.ReactElement;
}) {
    const path = usePathname();
    const active = sections.some((s) => s.items.some((i) => isActive(path, i.href)));
    return (
        <Popover
            label={label}
            align="start"
            className="max-h-[70vh] w-64 overflow-y-auto p-2"
            trigger={trigger(active)}
        >
            <div className="flex flex-col">
                {sections.map((s, i) => (
                    <div key={s.key}>
                        {i > 0 && <hr className="my-2 border-border" />}
                        {s.title && <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{s.title}</p>}
                        {s.items.map((it) => (
                            <PopoverClose asChild key={it.href}>
                                <Link
                                    href={it.href}
                                    aria-current={isActive(path, it.href) ? "page" : undefined}
                                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-medium"
                                >
                                    <AppIcon name={it.icon} className="size-5 shrink-0 text-muted-foreground" />
                                    {it.label}
                                </Link>
                            </PopoverClose>
                        ))}
                    </div>
                ))}
            </div>
        </Popover>
    );
}
