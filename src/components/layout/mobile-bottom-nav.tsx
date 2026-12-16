"use client";

import { House, LayoutGrid, Star, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { useUi } from "@/components/ui/ui-provider";
import { type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";
import { ServiceMenu } from "./service-menu";

/** หนึ่งช่องในแถบ: el = ลิงก์/ปุ่มที่แสดง · icon = ไอคอนในวงกลมลอยตอน active (แบบ matte/glass, ตะกร้าไม่มีเพราะไม่เคย active) */
type Tab = { key: string; active: boolean; icon?: typeof House; el: ReactNode };

/**
 * Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS
 * หน้าตาเลือกได้ที่หลังบ้าน (ui.tab_bar → components/features/admin/ui-editor.tsx):
 *   classic = แถบเดิม · matte / glass = เมนูที่เปิดอยู่ลอยขึ้นเป็นวงกลมในรอยเว้า (CSS .vz-tabbar ใน styles/globals.css)
 */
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
    const { tab_bar } = useUi();
    const isActive = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));

    function link({ href, label, icon: Icon }: { href: string; label: string; icon: typeof House }): Tab {
        const active = isActive(href);
        return {
            key: href,
            active,
            icon: Icon,
            el: (
                <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                        "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center text-[11px] leading-tight hover:bg-muted",
                        active ? "bg-primary/10 text-primary" : "text-muted-foreground",
                    )}
                >
                    <Icon className="size-5 shrink-0" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                    <span className="vz-tabbar-label w-full truncate">{label}</span>
                </Link>
            ),
        };
    }

    // รายการเมนู (ลำดับเดิม): หน้าแรก · บริการ · ตะกร้า · กระเป๋า|เติมเงิน|ดาว · บัญชี
    const showWallet = !!account && !account.hidden.includes("wallet");
    const tabs: Tab[] = [link({ href: "/", label: "หน้าแรก", icon: House })];
    if (shortcuts.services.length > 0)
        tabs.push({
            key: "services",
            // กฎเดียวกับใน service-menu.tsx: อยู่หน้าของบริการใดบริการหนึ่ง
            active: shortcuts.services.some(({ href }) => isActive(href)),
            icon: LayoutGrid,
            el: <ServiceMenu shortcuts={shortcuts} mobile />,
        });
    tabs.push({ key: "cart", active: false, el: <CartDrawer cart={cart} mobile /> });
    if (showWallet) tabs.push(link({ href: "/account/wallet", label: "กระเป๋า", icon: Wallet }));
    else if (shortcuts.topup) tabs.push(link({ href: "/topup", label: "เติมเงิน", icon: Wallet }));
    else if (rewards) tabs.push(link({ href: "/rewards", label: "ดาว", icon: Star }));
    // บัญชี active ทุกหน้า /account ยกเว้นหน้ากระเป๋า (ถ้ามีช่องกระเป๋าแยก)
    tabs.push({
        key: "account",
        active: isActive("/account") && !(showWallet && isActive("/account/wallet")),
        icon: UserRound,
        el: <AccountMenu account={account} variant="bottom" />,
    });

    // ---------- classic: แถบเดิม ----------
    if (tab_bar !== "matte" && tab_bar !== "glass")
        return (
            <nav
                aria-label="เมนูมือถือ"
                className="fixed inset-x-2 mx-auto max-w-lg p-1 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-border bg-card/95 shadow-[0_8px_30px_rgb(63_42_55/0.08)] backdrop-blur lg:hidden"
            >
                <ul className="grid auto-cols-fr grid-flow-col">
                    {tabs.map((t) => (
                        <li key={t.key} className="min-w-0">
                            {t.el}
                        </li>
                    ))}
                </ul>
            </nav>
        );

    // ---------- matte / glass: วงกลมลอยตรงเมนูที่เปิดอยู่ ----------
    const index = tabs.findIndex((t) => t.active);
    const current = index >= 0 ? tabs[index] : null;
    const BubbleIcon = current?.icon;
    return (
        <nav
            aria-label="เมนูมือถือ"
            data-notch={current ? "true" : "false"}
            // กึ่งกลางของช่องที่ active (%) → globals.css ใช้ทำรอยเว้า + วางวงกลม (ไม่มี padding ซ้ายขวา ให้ % ตรงกับช่อง)
            style={{ "--tab-x": `${((index + 0.5) / tabs.length) * 100}%` } as CSSProperties}
            className={cn(
                "vz-tabbar fixed inset-x-2 mx-auto max-w-lg bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 lg:hidden",
                tab_bar === "glass" && "vz-tabbar-glass",
            )}
        >
            <div className="vz-tabbar-bg" aria-hidden="true" />
            {current && <span className="vz-tabbar-rim" aria-hidden="true" />}
            {BubbleIcon && (
                <span className="vz-tabbar-bubble" aria-hidden="true">
                    <BubbleIcon className="size-6" strokeWidth={2} />
                </span>
            )}
            <ul className="relative grid auto-cols-fr grid-flow-col py-1">
                {tabs.map((t) => (
                    <li key={t.key} className="vz-tabbar-item min-w-0" data-active={t.active}>
                        {t.el}
                    </li>
                ))}
            </ul>
        </nav>
    );
}
