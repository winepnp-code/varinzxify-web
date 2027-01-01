"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";

import { ACCOUNT_SECTIONS } from "./account-sections";
import { AccountMenu } from "./account-menu";
import { Avatar } from "./avatar";
import { BackOfficeLink } from "./back-office-link";
import { SignOutButton } from "./sign-out-button";

/** ข้อมูลการ์ดโปรไฟล์ด้านบนเมนู (layout ของ /account ดึงจาก GET /me/profile + /memberships/current) */
export interface AccountCard {
    name: string;
    username: string | null;
    email: string | null;
    avatar: string | null;
    staffRole: "admin" | "super_admin" | null;
    /** ชื่อระดับสมาชิก (null = ไม่แสดงป้าย เช่น ปิดระบบสมาชิก) */
    tier: { label: string; vip: boolean } | null;
}

/** เมนูหน้าบัญชี: มือถือใช้แผงบัญชีเดียวกับหน้าร้าน จอใหญ่ใช้แถบข้าง */
export function AccountNav({
    hidden = [],
    showBackOffice = false,
    card,
}: {
    hidden?: string[];
    showBackOffice?: boolean;
    card?: AccountCard | null;
}) {
    const path = useSitePath();
    const item =
        "flex shrink-0 items-center justify-between gap-2 rounded-full px-4 py-2 text-sm transition-colors lg:rounded-xl lg:px-4 lg:py-2";
    return (
        <aside className="flex w-full min-w-0 flex-[1_1_240px] flex-col gap-4 lg:sticky lg:top-24 lg:max-w-72 lg:self-start lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-5 lg:shadow-sm">
            {card && (
                <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 lg:flex-col lg:border-0 lg:bg-transparent lg:p-0 lg:pb-2 lg:text-center">
                    <Avatar src={card.avatar} name={card.name} className="size-14 text-2xl lg:size-20 lg:text-3xl" />
                    <div className="flex min-w-0 flex-col gap-1 lg:items-center">
                        <p className="truncate font-display text-lg leading-tight lg:text-xl">{card.name}</p>
                        {card.username && <p className="truncate text-sm text-primary">@{card.username}</p>}
                        {card.email && <p className="truncate text-xs text-muted-foreground">{card.email}</p>}
                        {card.staffRole && (
                            <Badge tone={card.staffRole === "super_admin" ? "lavender" : "pink"} className="mt-1 w-fit">
                                {card.staffRole === "super_admin" ? "ผู้ดูแลระบบสูงสุด" : "ผู้ดูแลระบบ"}
                            </Badge>
                        )}
                        {card.tier && (
                            <Badge tone={card.tier.vip ? "peach" : "neutral"} className="mt-1 w-fit">
                                {card.tier.label}
                            </Badge>
                        )}
                    </div>
                </div>
            )}
            <div className="flex flex-wrap items-start justify-between gap-2 lg:hidden">
                <AccountMenu
                    account={{
                        name: card?.name ?? "บัญชีของฉัน",
                        avatar: card?.avatar ?? null,
                        hidden,
                        balance: null,
                        showBackOffice,
                    }}
                    variant="label"
                />
                <SignOutButton className="border-destructive/35 text-destructive" />
            </div>
            <nav aria-label="เมนูบัญชี" className="hidden lg:block">
                <ul className="flex flex-col gap-1">
                    {showBackOffice && (
                        <li className="mb-2">
                            <BackOfficeLink />
                        </li>
                    )}
                    {ACCOUNT_SECTIONS.filter((s) => !hidden.includes(s.slug)).map((s) => {
                        const href = s.slug ? `/account/${s.slug}` : "/account";
                        const active = path === href || Boolean(s.slug && path.startsWith(`${href}/`));
                        return (
                            <li key={s.slug} className="shrink-0">
                                <Link
                                    href={href}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        item,
                                        active
                                            ? "bg-primary/12 font-semibold text-primary"
                                            : "text-foreground/80 hover:bg-muted lg:bg-muted/50",
                                    )}
                                >
                                    {s.label}
                                    <ChevronRight aria-hidden="true" className="hidden size-4 opacity-60 lg:block" />
                                </Link>
                            </li>
                        );
                    })}
                    <li className="mt-2">
                        <SignOutButton className="w-full border-destructive/35 text-destructive" />
                    </li>
                </ul>
            </nav>
        </aside>
    );
}
