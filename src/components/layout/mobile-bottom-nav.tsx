"use client";

import { House, LayoutGrid, Package, ShoppingBag, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { cn } from "@/lib/utils";

const ITEMS = [
    { href: "/", label: "หน้าแรก", icon: House },
    { href: "/categories", label: "หมวดหมู่", icon: LayoutGrid },
    { href: "/cart", label: "ตะกร้า", icon: ShoppingBag },
    { href: "/rewards", label: "ดาว", icon: Star },
    { href: "/account", label: "บัญชี", icon: UserRound },
];

/** Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS */
export default function MobileBottomNav({ cart, rewards = true }: { cart: CartDrawerData; rewards?: boolean }) {
    const path = usePathname();
    const items = rewards
        ? ITEMS
        : ITEMS.map((i) => (i.href === "/rewards" ? { href: "/products", label: "สินค้า", icon: Package } : i));
    return (
        <nav
            aria-label="เมนูมือถือ"
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-border bg-card/95 shadow-[0_8px_30px_rgb(63_42_55/0.08)] backdrop-blur lg:hidden"
        >
            <ul className="grid grid-cols-5">
                {items.map(({ href, label, icon: Icon }) => {
                    if (href === "/cart")
                        return (
                            <li key={href}>
                                <CartDrawer cart={cart} mobile />
                            </li>
                        );
                    const active = href === "/" ? path === "/" : path.startsWith(href);
                    return (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]",
                                    active ? "text-primary" : "text-muted-foreground",
                                )}
                            >
                                <Icon className="size-5" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                                {label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
