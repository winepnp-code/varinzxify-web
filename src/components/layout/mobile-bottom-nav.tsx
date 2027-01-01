"use client";

import { House, LayoutGrid, Star, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type PointerEvent, type ReactNode, useRef } from "react";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { useUi } from "@/components/ui/ui-provider";
import { useSitePath } from "@/lib/use-site-path";
import { type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";
import { ServiceMenu } from "./service-menu";

/** หนึ่งช่องในแถบ: el = ลิงก์/ปุ่มที่แสดง · icon = ไอคอนในวงกลมลอยตอน active (แบบ matte/glass, ตะกร้าไม่มีเพราะไม่เคย active) */
type Tab = { key: string; active: boolean; icon?: typeof House; el: ReactNode };

/**
 * ไอคอนนูนตามตำแหน่งเมาส์/นิ้ว (แบบ dock) ของแถบร้านแน่น: ตั้ง --lift 0–1 ให้แต่ละปุ่มตามระยะห่างจากจุดที่ชี้
 * CSS ที่ใช้ --lift อยู่ที่ .vz-dock ใน styles/globals.css (ปิดเองเมื่อผู้ใช้ตั้งลดการเคลื่อนไหว)
 */
function useDockLift() {
    const ref = useRef<HTMLElement>(null);
    const items = () => ref.current?.querySelectorAll<HTMLElement>("li, .vz-dock-cart") ?? [];
    function lift(event: PointerEvent<HTMLElement>) {
        for (const item of items()) {
            const box = item.getBoundingClientRect();
            const distance = Math.abs(event.clientX - (box.left + box.width / 2));
            item.style.setProperty("--lift", Math.max(0, 1 - distance / 90).toFixed(2));
        }
    }
    function rest() {
        for (const item of items()) item.style.removeProperty("--lift");
    }
    return { ref, events: { onPointerMove: lift, onPointerDown: lift, onPointerLeave: rest, onPointerUp: rest, onPointerCancel: rest } };
}

/**
 * Section 16: Mobile Bottom Navigation — แสดงเฉพาะจอเล็ก, เว้นพื้นที่ safe-area ของ iOS
 * หน้าตาเลือกได้ที่หลังบ้าน (ui.tab_bar → components/features/admin/ui-editor.tsx):
 *   classic = แถบเดิม · matte / glass = เมนูที่เปิดอยู่ลอยขึ้นเป็นวงกลมในรอยเว้า (CSS .vz-tabbar ใน styles/globals.css)
 * variant="market" = หน้าแรกแบบร้านแน่น (ตั้งที่ /admin/settings/home_design) ใช้แถบกระจกของตัวเองแทน tab_bar:
 *   ปุ่มชุดเดียวกัน ตะกร้าเป็นวงกลมลอยอยู่กึ่งกลางพอดี และไอคอนนูนตามเมาส์/นิ้ว
 */
export default function MobileBottomNav({
    cart,
    account,
    shortcuts,
    rewards,
    variant = "default",
    preview = false,
}: {
    cart: CartDrawerData;
    account: AccountMenuData | null;
    shortcuts: StoreShortcuts;
    rewards: boolean;
    variant?: "default" | "market";
    /** พรีวิวหน้าแรกในหลังบ้าน → ไฮไลต์ปุ่มหน้าแรกเหมือนเว็บจริง ← app/home-design-preview/page.tsx */
    preview?: boolean;
}) {
    const pathname = useSitePath();
    const path = preview ? "/" : pathname;
    const { ref: dock, events: dockEvents } = useDockLift();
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
                    // ยังไม่ล็อกอิน = หน้าอื่นพาไปหน้าล็อกอิน ไม่ต้องโหลดรอไว้ · หน้าที่เปิดอยู่ก็ไม่ต้อง
                    prefetch={account && !active ? undefined : false}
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

    // ---------- ร้านแน่น: แถบกระจก ซ้าย | ตะกร้า | ขวา กว้างเท่ากัน (ตะกร้าอยู่กลางพอดี) ----------
    if (variant === "market") {
        const at = tabs.findIndex((t) => t.key === "cart");
        const side = (list: Tab[]) => (
            <ul className="grid auto-cols-fr grid-flow-col">
                {list.map((t) => (
                    <li key={t.key} className="min-w-0">
                        {t.el}
                    </li>
                ))}
            </ul>
        );
        return (
            <nav
                ref={dock}
                aria-label="เมนูมือถือ"
                {...dockEvents}
                className="vz-dock fixed inset-x-2 mx-auto max-w-lg bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-white/50 bg-card/55 shadow-[0_10px_30px_color-mix(in_oklab,var(--primary)_18%,transparent)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
            >
                <div className="grid grid-cols-[1fr_auto_1fr] items-end">
                    {side(tabs.slice(0, at))}
                    <div className="vz-dock-cart grid place-items-center px-2 pb-2">
                        <CartDrawer cart={cart} raised />
                    </div>
                    {side(tabs.slice(at + 1))}
                </div>
            </nav>
        );
    }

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
