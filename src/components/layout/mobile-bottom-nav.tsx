"use client";

import { House, LayoutGrid, Package, ShoppingBag, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
    { href: "/", label: "หน้าแรก", icon: House },
    { href: "/categories", label: "หมวดหมู่", icon: LayoutGrid },
    { href: "/cart", label: "ตะกร้า", icon: ShoppingBag },
    { href: "/rewards", label: "ดาว", icon: Star },
    { href: "/account", label: "บัญชี", icon: UserRound },
];

/** Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS */
export default function MobileBottomNav({ cartCount, rewards = true }: { cartCount: number; rewards?: boolean }) {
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
                                {href === "/cart" && cartCount > 0 && (
                                    <span className="absolute right-[22%] top-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
