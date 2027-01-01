"use client";

import { ChevronDown, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { AppIcon } from "@/components/ui/app-icon";
import { Popover, PopoverClose, Sheet, SheetClose } from "@/components/ui/overlay";
import { useSitePath } from "@/lib/use-site-path";
import type { StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

const colors = ["bg-pastel-pink","bg-pastel-lavender","bg-pastel-mint","bg-pastel-peach","bg-pastel-sky"];

// ใช้รายการที่ผ่านการตรวจช่องทางฝั่งเซิร์ฟเวอร์ชุดเดียวกันทั้งสองขนาดจอ
export function ServiceMenu({shortcuts, mobile=false}:{shortcuts:StoreShortcuts; mobile?:boolean}) {
    const path = useSitePath();
    const services = shortcuts.services;
    if (!services.length) return null;
    const active = services.some(({href})=>path===href || path.startsWith(href+"/"));
    const Close = mobile ? SheetClose : PopoverClose;
    const items = <div className="grid grid-cols-3 gap-2">
        {services.map(({href,label,icon},i)=>(
            <Close asChild key={href}>
                <Link href={href} aria-current={href===path?"page":undefined}
                    className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl p-2 text-center text-xs font-medium transition hover:bg-muted aria-[current=page]:bg-muted">
                    <span className={cn("grid size-11 place-items-center rounded-2xl text-foreground",colors[i%colors.length])}>
                        <AppIcon name={icon} className="size-6"/>
                    </span>
                    {label}
                </Link>
            </Close>
        ))}
    </div>;
    if(mobile) return <Sheet side="bottom" title="เลือกบริการ" trigger={
        <button type="button" className={cn("flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] transition-colors hover:bg-muted",active?"bg-primary/10 text-primary":"text-muted-foreground")}>
            <LayoutGrid className="size-5" aria-hidden="true"/>บริการ
        </button>}>{items}</Sheet>;
    return <Popover label="บริการทั้งหมด" align="start" className="w-[22rem] p-3" trigger={
        <button className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium whitespace-nowrap text-primary-foreground transition hover:brightness-105" type="button">
            <LayoutGrid className="size-4" aria-hidden="true"/>บริการ <ChevronDown className="size-4" aria-hidden="true"/>
        </button>}>{items}</Popover>;
}
