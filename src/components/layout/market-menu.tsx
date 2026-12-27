"use client";

import {
    ArrowRight, BadgePercent, CircleHelp, Crown, Flame, Heart, House, LayoutDashboard, LayoutGrid, LogIn,
    PackagePlus, UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { CategoryIcon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export type MarketMenuData = {
    /** ช่องทางขายที่เปิด (lib/channels.ts) */
    channels: { key: string; href: string; label: string; icon: string }[];
    /** แท็บพิเศษ Robux (null = ยังไม่เปิดขาย ← lib/channels.ts robuxLink) */
    robux: { href: string; label: string; icon: string } | null;
    promotions: boolean;
    favorites: boolean;
    membership: boolean;
    contact: boolean;
    /** รูปการ์ดสมาชิก = รูปแถบสมัครสมาชิกที่ตั้งใน /admin/settings/home_design (null = ไม่มีรูป) */
    mascot: string | null;
    loggedIn: boolean;
    backOffice: boolean;
};

/**
 * เมนูลิ้นชักมือถือของร้านแน่น (กดปุ่ม ☰ ที่หัวเว็บ) ← site-header.tsx ส่งเป็น children ของ MobileNav
 * เรียงตามรูปอ้างอิง: หน้าแรก / หมวดหมู่ + ช่องทาง / โปรโมชัน ขายดี ใหม่ / รายการโปรด / การ์ดสมาชิก / ช่วยเหลือ
 */
export function MarketMenu({ data }: { data: MarketMenuData }) {
    const path = usePathname();
    function item(href: string, label: string, icon: ReactNode, sub = false) {
        const active = href === "/" ? path === "/" : path === href.split("?")[0] && !href.includes("?");
        return (
            <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "flex items-center gap-3 rounded-xl px-3 font-medium text-foreground/85 hover:bg-primary/10 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-primary",
                    sub ? "ml-4 py-2 text-[15px]" : "py-2.5 text-base",
                    active && "bg-primary/12 font-semibold text-primary",
                )}
            >
                {icon}
                <span className="min-w-0 truncate">{label}</span>
            </Link>
        );
    }
    const line = <hr className="my-1.5 border-primary/10" />;
    return (
        <nav aria-label="เมนูหลัก (มือถือ)" className="flex flex-col gap-0.5 pb-4">
            {data.backOffice && (
                <Link
                    href="/admin"
                    className="mb-2 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-3 font-semibold text-primary"
                >
                    <LayoutDashboard className="size-5" aria-hidden="true" />
                    จัดการหลังบ้าน
                </Link>
            )}
            {item("/", "หน้าแรก", <House fill="currentColor" aria-hidden="true" />)}
            {data.robux && (
                <Link href={data.robux.href} aria-current={path === data.robux.href ? "page" : undefined}
                    className="flex items-center gap-3 rounded-xl bg-primary/12 px-3 py-2.5 text-base font-semibold text-primary hover:bg-primary/20">
                    <CategoryIcon name={data.robux.icon} className="size-5 shrink-0" />{data.robux.label}
                </Link>
            )}
            {line}
            {item("/categories", "หมวดหมู่", <LayoutGrid aria-hidden="true" />)}
            {data.channels.map(({ href, label, icon }) => item(href, label, <CategoryIcon name={icon} />, true))}
            {line}
            {data.promotions && item("/promotions", "โปรโมชัน", <BadgePercent aria-hidden="true" />)}
            {item("/products?sort=popular", "สินค้าขายดี", <Flame aria-hidden="true" />)}
            {item("/products?sort=newest", "สินค้าใหม่", <PackagePlus aria-hidden="true" />)}
            {line}
            {data.favorites && item(
                data.loggedIn ? "/account/favorites" : "/login?next=%2Faccount%2Ffavorites",
                "รายการโปรด",
                <Heart aria-hidden="true" />,
            )}
            {item(
                data.loggedIn ? "/account" : "/login?next=%2Faccount",
                data.loggedIn ? "บัญชีของฉัน" : "เข้าสู่ระบบ",
                data.loggedIn ? <UserRound aria-hidden="true" /> : <LogIn aria-hidden="true" />,
            )}
            {data.membership && (
                // การ์ดสมาชิกพรีเมียม (พื้นไล่สีพาสเทลจาก token ธีม)
                <Link
                    href="/membership"
                    className="relative my-2 grid justify-items-center overflow-hidden rounded-2xl border border-primary/15 bg-linear-to-b from-pastel-lavender to-pastel-pink px-3 pb-3 pt-2 text-center"
                >
                    <Crown className="absolute left-3 top-3 size-5 text-primary" fill="currentColor" aria-hidden="true" />
                    {data.mascot && (
                        // eslint-disable-next-line @next/next/no-img-element -- รูปมาสคอต/รูปที่แอดมินอัปโหลด (ย่อแล้ว)
                        <img src={data.mascot} alt="" width={112} height={112} className="size-24 object-contain" />
                    )}
                    <strong className="font-display text-xl text-primary">สมาชิกพรีเมียม</strong>
                    <span className="text-sm text-foreground/80">สิทธิพิเศษเพียบ!</span>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">
                        สมัครเลย <ArrowRight className="size-4" aria-hidden="true" />
                    </span>
                </Link>
            )}
            {data.contact && item("/contact", "ช่วยเหลือ / ติดต่อเรา", <CircleHelp aria-hidden="true" />)}
        </nav>
    );
}
