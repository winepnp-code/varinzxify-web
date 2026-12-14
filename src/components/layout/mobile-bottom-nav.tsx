"use client";

import { House, LayoutGrid, Package, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { StoreSearch } from "@/components/layout/store-search";
import { currentCatalog, type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

/** Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS */
export default function MobileBottomNav({
    cart,
    account,
    shortcuts,
    rewards,
}: {
    cart: CartDrawerData;
    account: AccountMenuData | null;
    shortcuts: StoreShortcuts;
    rewards: boolean;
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
