"use client";

import {
    Bell,
    ClipboardList,
    Coins,
    CreditCard,
    FileText,
    Type,
    Gift,
    Heart,
    LifeBuoy,
    LogIn,
    MessageSquare,
    Package,
    Receipt,
    Settings,
    ShieldCheck,
    Star,
    Ticket,
    UserRound,
    Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Popover, Sheet } from "@/components/ui/overlay";
import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import { ACCOUNT_SECTIONS } from "./account-sections";
import { Avatar } from "./avatar";
import { BackOfficeLink } from "./back-office-link";
import { SignOutButton } from "./sign-out-button";

type Section = (typeof ACCOUNT_SECTIONS)[number]["slug"];
const GROUPS = [
    { label: "ข้อมูลบัญชี", items: { "": UserRound, settings: Settings, notifications: Bell } },
    {
        label: "สินค้าและการชำระเงิน",
        items: {
            orders: ClipboardList,
            packages: Package,
            fonts: Type,
            wallet: Wallet,
            payments: CreditCard,
            receipts: Receipt,
            "tax-invoices": FileText,
        },
    },
    {
        label: "สิทธิ์และบริการ",
        items: {
            favorites: Heart,
            coupons: Ticket,
            referrals: Gift,
            stars: Star,
            redemptions: Coins,
            reviews: MessageSquare,
            claims: ShieldCheck,
        },
    },
] as const;
const sectionLabels = new Map(ACCOUNT_SECTIONS.map(({ slug, label }) => [slug, label]));
const desktopQuery = "(min-width: 64rem)";
function subscribeToViewport(notify: () => void) {
    const query = window.matchMedia(desktopQuery);
    query.addEventListener("change", notify);
    return () => query.removeEventListener("change", notify);
}
const isDesktop = () => window.matchMedia(desktopQuery).matches;
const serverViewport = () => false;

export type AccountMenuData = {
    name: string;
    avatar: string | null;
    hidden: string[];
    balance: number | null;
    showBackOffice: boolean;
};

export function AccountMenu({
    account,
    variant = "icon",
}: {
    account: AccountMenuData | null;
    variant?: "icon" | "bottom" | "label";
}) {
    const path = useSitePath();
    const desktop = useSyncExternalStore(subscribeToViewport, isDesktop, serverViewport);
    // ปิดเมนูเมื่อเปลี่ยนหน้า รวมถึงการย้ายหน้าจากภายนอกแผง
    return (
        <AccountMenuTrigger
            key={`${path}-${desktop}`}
            account={account}
            variant={variant}
            path={path}
            desktop={desktop}
        />
    );
}

function AccountMenuTrigger({
    account,
    variant,
    path,
    desktop,
}: {
    account: AccountMenuData | null;
    variant: "icon" | "bottom" | "label";
    path: string;
    desktop: boolean;
}) {
    const [open, setOpen] = useState(false);
    const active = path === "/account" || path.startsWith("/account/");
    const triggerClass = cn(
        "shrink-0 place-items-center hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
        variant === "icon" && "grid size-11 rounded-full",
        variant === "bottom" && "flex min-h-14 w-full flex-col justify-center gap-0.5 rounded-2xl text-[11px]",
        variant === "label" &&
            "inline-flex min-h-11 gap-2 rounded-full border border-border bg-card px-3 text-sm font-medium",
        active && "text-primary",
    );

    if (!account)
        return (
            <Link href="/login?next=%2Faccount" prefetch={false} aria-label="เข้าสู่ระบบ" className={triggerClass}>
                <LogIn className="size-5" aria-hidden="true" />
                {variant !== "icon" && "เข้าสู่ระบบ"}
            </Link>
        );

    const trigger = (
        <button type="button" aria-label="เปิดเมนูบัญชี" className={triggerClass}>
            <Avatar
                src={account.avatar}
                name={account.name}
                className={variant === "bottom" ? "size-5 text-[11px]" : "size-8 text-sm"}
            />
            {variant === "bottom" ? "บัญชี" : variant === "label" ? "เมนูบัญชี" : null}
        </button>
    );
    const close = () => setOpen(false);
    const links = <AccountMenuLinks account={account} path={path} close={close} />;
    const logout = <SignOutButton className="w-full border-destructive/35 text-destructive" />;
    const title = account.name || "บัญชีของฉัน";

    return desktop ? (
        <Popover label="เมนูบัญชี" align="end" open={open} onOpenChange={setOpen} trigger={trigger} className="p-0">
            <div className="flex max-h-[min(38rem,var(--radix-popover-content-available-height))] flex-col overflow-hidden">
                <p className="shrink-0 truncate border-b px-4 py-3 font-semibold">{title}</p>
                <div className="min-h-0 overflow-y-auto overscroll-contain px-3 py-2">{links}</div>
                <div className="shrink-0 border-t p-3">{logout}</div>
            </div>
        </Popover>
    ) : (
        <Sheet
            side="bottom"
            title={<span className="block truncate">{title}</span>}
            open={open}
            onOpenChange={setOpen}
            trigger={trigger}
            footer={logout}
        >
            {links}
        </Sheet>
    );
}

function AccountMenuLinks({ account, path, close }: { account: AccountMenuData; path: string; close: () => void }) {
    return (
        <nav aria-label="รายการบัญชี" className="space-y-3 text-sm">
            {account.showBackOffice && <BackOfficeLink onClick={close} />}
            {GROUPS.map(({ label, items }) => {
                const visible = (Object.entries(items) as [Section, typeof UserRound][]).filter(
                    ([slug]) => !account.hidden.includes(slug),
                );
                if (!visible.length) return null;
                return (
                    <div key={label}>
                        <p className="px-2 text-xs font-medium text-muted-foreground">{label}</p>
                        <ul>
                            {visible.map(([slug, Icon]) => {
                                const href = slug ? `/account/${slug}` : "/account";
                                const active = path === href || Boolean(slug && path.startsWith(`${href}/`));
                                return (
                                    <li key={slug}>
                                        <Link
                                            href={href}
                                            onClick={close}
                                            aria-current={active ? "page" : undefined}
                                            className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"
                                        >
                                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                                            <span className="flex-1">{sectionLabels.get(slug)}</span>
                                            {slug === "wallet" && account.balance !== null && (
                                                <span className="text-xs tabular-nums">
                                                    {formatTHB(account.balance)}
                                                </span>
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                );
            })}
            {/* คู่มือการใช้งาน (app/(main)/help) */}
            <Link
                href="/help"
                onClick={close}
                aria-current={path.startsWith("/help") ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-lg border-t border-border px-2 pt-3 hover:bg-muted aria-[current=page]:text-primary"
            >
                <LifeBuoy className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">คู่มือการใช้งาน</span>
            </Link>
        </nav>
    );
}
