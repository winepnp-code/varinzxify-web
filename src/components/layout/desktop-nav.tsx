"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { Popover, PopoverClose, Tip } from "@/components/ui/overlay";
import type { NavItem, NavSection } from "@/lib/store-nav";
import { cn } from "@/lib/utils";

import { isActive } from "./store-drawer-nav";

/**
 * แถบเมนูบนคอม แถวเดียวกับโลโก้ (อยู่กลางระหว่างโลโก้กับปุ่มขวา) ← site-header.tsx · รายการมาจาก lib/store-nav.ts (desktopNav)
 *   main = แท็บหน้าสำคัญ (ไอคอน+ชื่อ) · หน้าที่เปิดอยู่มีเส้นใต้สี primary
 *   help = ปุ่ม "ช่วยเหลือ" (ไอคอนหูฟัง) เปิดรายการช่วยเหลือ/ติดต่อเรา
 *   more = ปุ่ม "เพิ่มเติม" แบ่งหมวดมีเส้นคั่น
 *   ชื่อแท็บโชว์เมื่อ "วัดแล้วพอดีจริง": แถวเงา (ghost) ล่องหนกางชื่อเต็มไว้ แล้วเทียบกับความกว้างแถบ
 *   → ไม่พอ (จอโน้ตบุ๊ก / ล็อกอินแล้วมีปุ่มกระเป๋าเงิน / แอดมินตั้งชื่อยาว) เหลือแต่ไอคอน ชื่ออยู่ใน Tip ไม่ล้นทับปุ่มขวา
 */
export function DesktopNav({ main, help, more }: { main: NavItem[]; help: NavItem[]; more: NavSection[] }) {
    const path = usePathname();
    const navRef = useRef<HTMLElement>(null);
    const ghostRef = useRef<HTMLDivElement>(null);
    // null = ยังไม่ได้วัด (ตอน render ฝั่งเซิร์ฟเวอร์) → ใช้ container query กว้างๆ ไปก่อน
    const [fit, setFit] = useState<boolean | null>(null);

    useLayoutEffect(() => {
        const nav = navRef.current;
        const ghost = ghostRef.current;
        if (!nav || !ghost) return;
        const check = () => setFit(ghost.offsetWidth <= nav.clientWidth);
        check();
        // วัดใหม่เมื่อแถบกว้าง/แคบลง หรือฟอนต์โหลดเสร็จแล้วชื่อยาวขึ้น
        const ro = new ResizeObserver(check);
        ro.observe(nav);
        ro.observe(ghost);
        return () => ro.disconnect();
    }, []);

    const tab = (active: boolean) =>
        cn(
            "relative flex h-16 items-center gap-2 whitespace-nowrap px-3 text-[15px] transition-colors hover:text-foreground",
            "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full",
            active ? "font-medium text-primary after:bg-primary" : "text-muted-foreground",
        );
    // ซ่อนชื่อด้วย sr-only (โปรแกรมอ่านหน้าจอยังอ่านได้)
    // not-sr-only ตั้ง white-space: normal → ต้องใส่ whitespace-nowrap ซ้ำ ไม่งั้นชื่อตัด 2 บรรทัด
    const label =
        fit === null
            ? "sr-only @[62rem]:not-sr-only @[62rem]:whitespace-nowrap"
            : fit
              ? "whitespace-nowrap"
              : "sr-only";
    const row = "flex items-center gap-1";

    return (
        <nav ref={navRef} aria-label="เมนูหลัก" className="@container relative hidden min-w-0 flex-1 lg:block">
            {/* แถวเงาสำหรับวัดความกว้างตอนโชว์ชื่อครบ: ล่องหน ไม่รับคลิก ไม่ถูกอ่าน · กรอบ overflow-hidden กันหน้าเลื่อนข้าง */}
            <div aria-hidden="true" className="pointer-events-none invisible absolute inset-0 overflow-hidden">
                <div ref={ghostRef} className={cn(row, "w-max")}>
                    {main.map((it) => (
                        <span key={it.href} className={tab(false)}>
                            <AppIcon name={it.icon} className="size-5 shrink-0" />
                            {it.label}
                        </span>
                    ))}
                    {help.length > 0 && (
                        <span className={tab(false)}>
                            <AppIcon name="headphones" className="size-5 shrink-0" />
                            ช่วยเหลือ
                            <ChevronDown className="size-4" />
                        </span>
                    )}
                    {more.length > 0 && (
                        <span className={tab(false)}>
                            เพิ่มเติม
                            <ChevronDown className="size-4" />
                        </span>
                    )}
                </div>
            </div>

            <div className={cn(row, "justify-center")}>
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
