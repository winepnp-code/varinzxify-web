"use client";

import { House, LayoutGrid, Package, Star, TicketPercent, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { SiteUpdateBell } from "@/components/layout/site-update-bell";
import { StoreSearch } from "@/components/layout/store-search";
import { currentCatalog, type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

/** Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS */
export default function MobileBottomNav({
    cart,
    account,
    shortcuts,
    rewards,
    variant = "default",
    coupons = false,
}: {
    cart: CartDrawerData;
    account: AccountMenuData | null;
    shortcuts: StoreShortcuts;
    rewards: boolean;
    /** market = แถบล่าง 4 ปุ่มของหน้าแรกแบบร้านแน่น (ตั้งที่ /admin/settings/home_design) */
    variant?: "default" | "market";
    /** ร้านเปิดฟังก์ชันคูปองไหม → ปุ่ม "แจกโค้ด" */
    coupons?: boolean;
}) {
    const path = usePathname();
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
                    <Icon className="size-5 shrink-0" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                    <span className="w-full truncate">{label}</span>
                </Link>
            </li>
        );
    }
    if (variant === "market") {
        // แถบเต็มความกว้าง พื้นม่วงอ่อนจาก token primary · ปุ่มใช้ของเดิม (บัญชี/กระดิ่ง/ตะกร้า)
        return (
            <nav
                aria-label="เมนูมือถือ"
                className="fixed inset-x-0 bottom-0 z-40 rounded-t-[1.5rem] border-t border-primary/15 bg-linear-to-b from-card/95 to-primary/12 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 shadow-[0_-6px_24px_color-mix(in_oklab,var(--primary)_10%,transparent)] backdrop-blur lg:hidden"
            >
                <ul className="grid auto-cols-fr grid-flow-col">
                    <li className="min-w-0">
                        <AccountMenu account={account} variant="bottom" label="เมนูผู้ใช้งาน" />
                    </li>
                    {coupons &&
                        link({
                            // ยังไม่เข้าระบบ → หน้าเข้าสู่ระบบแล้วกลับมาที่คูปอง (proxy.ts ตรวจสิทธิ์ /account)
                            href: account ? "/account/coupons" : "/login?next=%2Faccount%2Fcoupons",
                            label: "แจกโค้ด",
                            icon: TicketPercent,
                        })}
                    <li className="min-w-0">
                        <SiteUpdateBell isAuthenticated={Boolean(account)} bottom />
                    </li>
                    <li className="min-w-0">
                        <CartDrawer cart={cart} mobile />
                    </li>
                </ul>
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
                {rewards
                    ? link({ href: "/rewards", label: "ดาว", icon: Star })
                    : catalog && (
                          <li>
                              <StoreSearch shortcuts={shortcuts} bottom />
                          </li>
                      )}
                {account &&
                    !account.hidden.includes("wallet") &&
                    link({ href: "/account/wallet", label: "กระเป๋า", icon: Wallet })}
                <li>
                    <AccountMenu account={account} variant="bottom" />
                </li>
            </ul>
        </nav>
    );
}
