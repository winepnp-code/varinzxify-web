"use client";

import { House, LayoutGrid, Package, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type PointerEvent, useRef } from "react";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { StoreSearch } from "@/components/layout/store-search";
import { currentCatalog, type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

/**
 * ไอคอนนูนตามตำแหน่งเมาส์/นิ้ว (แบบ dock): ตั้ง --lift 0–1 ให้แต่ละปุ่มตามระยะห่างจากจุดที่ชี้
 * CSS ที่ใช้ --lift อยู่ที่ .vz-dock ใน styles/globals.css (ปิดเองเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว)
 */
function useDockLift() {
    const ref = useRef<HTMLElement>(null);
    function lift(event: PointerEvent<HTMLElement>) {
        for (const item of ref.current?.querySelectorAll<HTMLElement>("li, .vz-dock-cart") ?? []) {
            const box = item.getBoundingClientRect();
            const distance = Math.abs(event.clientX - (box.left + box.width / 2));
            item.style.setProperty("--lift", Math.max(0, 1 - distance / 90).toFixed(2));
        }
    }
    function rest() {
        for (const item of ref.current?.querySelectorAll<HTMLElement>("li, .vz-dock-cart") ?? []) item.style.removeProperty("--lift");
    }
    return { ref, events: { onPointerMove: lift, onPointerDown: lift, onPointerLeave: rest, onPointerUp: rest, onPointerCancel: rest } };
}

/** Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS */
export default function MobileBottomNav({
    cart,
    account,
    shortcuts,
    rewards,
    variant = "default",
}: {
    cart: CartDrawerData;
    account: AccountMenuData | null;
    shortcuts: StoreShortcuts;
    rewards: boolean;
    /** market = แถบกระจกของหน้าแรกแบบร้านแน่น (ตั้งที่ /admin/settings/home_design) */
    variant?: "default" | "market";
}) {
    const path = usePathname();
    const { ref: dock, events: dockEvents } = useDockLift();
    const catalog = currentCatalog(path, shortcuts);
    const browse = catalog
        ? catalog.href === "/products"
            ? { href: "/categories", label: "หมวดหมู่", icon: LayoutGrid }
            : { href: catalog.href, label: catalog.label, icon: Package }
        : shortcuts.topup
          ? { href: "/topup", label: "เติมเงิน", icon: Wallet }
          : null;
    function link({ href, label, icon: Icon }: { href: string; label: string; icon: typeof House }) {
        const active = path === href || (href !== "/" && path.startsWith(`${href}/`));
        return (
            <li className="min-w-0">
                <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                        "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center text-[11px] leading-tight hover:bg-muted",
                        active ? "text-primary" : "text-muted-foreground",
                    )}
                >
                    <Icon className="size-5 shrink-0" aria-hidden="true" strokeWidth={active ? 2 : 1.75} />
                    <span className="w-full truncate">{label}</span>
                </Link>
            </li>
        );
    }
    // ปุ่มชุดเดิม (ใช้ทั้งแถบปกติและแถบกระจกของร้านแน่น)
    const side = rewards
        ? link({ href: "/rewards", label: "ดาว", icon: Star })
        : catalog && (
              <li>
                  <StoreSearch shortcuts={shortcuts} bottom />
              </li>
          );
    const wallet = account &&
        !account.hidden.includes("wallet") &&
        link({ href: "/account/wallet", label: "กระเป๋า", icon: Wallet });
    const user = (
        <li>
            <AccountMenu account={account} variant="bottom" />
        </li>
    );
    if (variant === "market") {
        // ร้านแน่น: แถบกระจกลอย · ตะกร้าปุ่มกลมใหญ่อยู่กึ่งกลางพอดี (ซ้าย | ตะกร้า | ขวา กว้างเท่ากัน)
        // ไอคอนนูนขึ้นตามเมาส์/นิ้ว → useDockLift + .vz-dock ใน styles/globals.css
        return (
            <nav
                ref={dock}
                aria-label="เมนูมือถือ"
                {...dockEvents}
                className="vz-dock fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-white/50 bg-card/55 shadow-[0_10px_30px_color-mix(in_oklab,var(--primary)_18%,transparent)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
            >
                <div className="grid grid-cols-[1fr_auto_1fr] items-end">
                    <ul className="grid auto-cols-fr grid-flow-col">
                        {link({ href: "/", label: "หน้าแรก", icon: House })}
                        {browse && link(browse)}
                        {wallet}
                    </ul>
                    <div className="vz-dock-cart grid place-items-center px-2 pb-2">
                        <CartDrawer cart={cart} raised />
                    </div>
                    <ul className="grid auto-cols-fr grid-flow-col">
                        {side}
                        {user}
                    </ul>
                </div>
            </nav>
        );
    }
    return (
        <nav
            aria-label="เมนูมือถือ"
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-border bg-card/95 shadow-[0_8px_30px_rgb(63_42_55/0.08)] backdrop-blur lg:hidden"
        >
            <ul className="grid auto-cols-fr grid-flow-col">
                {link({ href: "/", label: "หน้าแรก", icon: House })}
                {browse && link(browse)}
                <li>
                    <CartDrawer cart={cart} mobile />
                </li>
                {side}
                {wallet}
                {user}
            </ul>
        </nav>
    );
}
