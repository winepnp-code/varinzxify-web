"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { Popover, PopoverClose } from "@/components/ui/overlay";
import { isActive } from "@/lib/channels";
import type { NavItem, NavSection } from "@/lib/store-nav";
import { cn } from "@/lib/utils";

/**
 * แถบเมนูบนคอม แถวเดียวกับโลโก้ (อยู่กลางระหว่างโลโก้กับปุ่มขวา) ← site-header.tsx · รายการมาจาก lib/store-nav.ts (desktopNav)
 *   main = แท็บหน้าสำคัญ (ไอคอน + ชื่อหน้าเสมอ) · หน้าที่เปิดอยู่มีเส้นใต้สี primary
 *   help = ปุ่ม "ช่วยเหลือ" (ไอคอนหูฟัง) เปิดรายการช่วยเหลือ/ติดต่อเรา
 *   more = ปุ่ม "เพิ่มเติม" แบ่งหมวดมีเส้นคั่น
 *   แถบไม่พอ (จอโน้ตบุ๊ก / ล็อกอินแล้วมีปุ่มกระเป๋าเงิน) → แท็บท้ายแถวย้ายเข้าปุ่ม "เพิ่มเติม" ทีละอัน (ชื่อยังครบ)
 *   วัดจากแถวเงา (ghost) ล่องหนที่กางทุกแท็บไว้ แล้วนับว่าใส่ได้กี่แท็บ
 */
export function DesktopNav({ main, help, more }: { main: NavItem[]; help: NavItem[]; more: NavSection[] }) {
    const path = usePathname();
    const navRef = useRef<HTMLElement>(null);
    const ghostRef = useRef<HTMLDivElement>(null);
    // จำนวนแท็บหลักที่โชว์บนแถบ · null = ยังไม่ได้วัด (ตอน render ฝั่งเซิร์ฟเวอร์) → โชว์หมด แต่ตัดส่วนเกินไว้ไม่ให้ล้น
    const [count, setCount] = useState<number | null>(null);

    useLayoutEffect(() => {
        const nav = navRef.current;
        const ghost = ghostRef.current;
        if (!nav || !ghost) return;
        const check = () => {
            const gap = parseFloat(getComputedStyle(ghost).columnGap) || 0;
            const w = [...ghost.children].map((el) => {
                const css = getComputedStyle(el);
                return (el as HTMLElement).offsetWidth + parseFloat(css.marginLeft) + parseFloat(css.marginRight) + gap;
            });
            // ลำดับในแถวเงา: แท็บหลักทั้งหมด → ปุ่มช่วยเหลือ (ถ้ามี) → ปุ่มเพิ่มเติม
            const tabs = w.slice(0, main.length);
            const helpW = help.length > 0 ? w[main.length]! : 0;
            const moreW = w[w.length - 1]!;
            const room = nav.clientWidth;
            const sum = (n: number) => tabs.slice(0, n).reduce((a, b) => a + b, 0);
            // ใส่ได้ครบ: ต้องมีปุ่มเพิ่มเติมเฉพาะเมื่อมีรายการอื่นอยู่แล้ว
            if (sum(tabs.length) + helpW + (more.length > 0 ? moreW : 0) <= room) return setCount(tabs.length);
            let n = tabs.length - 1;
            while (n > 0 && sum(n) + helpW + moreW > room) n--;
            setCount(n);
        };
        check();
        // วัดใหม่เมื่อแถบกว้าง/แคบลง หรือฟอนต์โหลดเสร็จแล้วชื่อยาวขึ้น
        const ro = new ResizeObserver(check);
        ro.observe(nav);
        ro.observe(ghost);
        return () => ro.disconnect();
    }, [main.length, help.length, more.length]);

    const shown = count === null ? main : main.slice(0, count);
    const moved = count === null ? [] : main.slice(count);
    // แท็บที่ย้ายมาอยู่บนสุดของปุ่ม "เพิ่มเติม"
    const moreSections: NavSection[] = moved.length > 0 ? [{ key: "main", title: null, items: moved }, ...more] : more;

    const tab = (active: boolean) =>
        cn(
            "relative flex h-16 items-center gap-2 whitespace-nowrap px-3 text-[15px] transition-colors hover:text-foreground",
            "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full",
            active ? "font-medium text-primary after:bg-primary" : "text-muted-foreground",
        );
    // แท็บเด่น (Robux ← lib/channels.ts ROBUX_LINK): ปุ่มพื้นสี primary แทนตัวหนังสือธรรมดา
    const special = (active: boolean) =>
        cn(
            "mx-1 flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-[15px] font-semibold text-primary-foreground transition hover:brightness-105",
            active && "ring-2 ring-primary/40 ring-offset-2 ring-offset-background",
        );
    const row = "flex items-center gap-1";

    return (
        <nav ref={navRef} aria-label="เมนูหลัก" className="relative hidden min-w-0 flex-1 lg:block">
            {/* แถวเงาสำหรับวัด: ล่องหน ไม่รับคลิก ไม่ถูกอ่าน · กรอบ overflow-hidden กันหน้าเลื่อนข้าง */}
            <div aria-hidden="true" className="pointer-events-none invisible absolute inset-0 overflow-hidden">
                <div ref={ghostRef} className={cn(row, "w-max")}>
                    {main.map((it) => (
                        <span key={it.href} className={it.highlight ? special(false) : tab(false)}>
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
                    <span className={tab(false)}>
                        เพิ่มเติม
                        <ChevronDown className="size-4" />
                    </span>
                </div>
            </div>

            <div className={cn(row, "justify-center", count === null && "overflow-hidden")}>
                {shown.map((it) => {
                    const active = isActive(path, it.href);
                    return (
                        <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined} className={it.highlight ? special(active) : tab(active)}>
                            <AppIcon name={it.icon} className="size-5 shrink-0" />
                            {it.label}
                        </Link>
                    );
                })}

                {help.length > 0 && (
                    <NavMenu
                        label="เมนูช่วยเหลือ"
                        sections={[{ key: "help", title: null, items: help }]}
                        trigger={(active) => (
                            <button type="button" className={tab(active)}>
                                <AppIcon name="headphones" className="size-5 shrink-0" />
                                ช่วยเหลือ
                                <ChevronDown className="size-4" aria-hidden="true" />
                            </button>
                        )}
                    />
                )}

                {moreSections.length > 0 && (
                    <NavMenu
                        label="เมนูเพิ่มเติม"
                        sections={moreSections}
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
