"use client";

import { ChevronRight, Database, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/app/actions/account";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { ACCOUNT_SECTIONS } from "./account-sections";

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

/** วงกลมรูปโปรไฟล์ ไม่มีรูป = ตัวอักษรแรกของชื่อ (ใช้ซ้ำในฟอร์มข้อมูลบัญชี) */
export function Avatar({ src, name, className }: { src: string | null; name: string; className?: string }) {
    return (
        <span
            className={cn(
                "grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-display text-primary-foreground",
                className,
            )}
        >
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- รูปจาก storage ขนาดเล็ก 256px อยู่แล้ว
                <img src={src} alt="" className="size-full object-cover" />
            ) : (
                <span aria-hidden="true">{(name.trim()[0] ?? "?").toUpperCase()}</span>
            )}
        </span>
    );
}

/** เมนูหน้าบัญชี: การ์ดโปรไฟล์ + รายการเมนู (จอใหญ่เรียงลง · มือถือเลื่อนแนวนอน) */
export function AccountNav({
    hidden = [],
    showBackOffice = false,
    card,
}: {
    hidden?: string[];
    showBackOffice?: boolean;
    card?: AccountCard | null;
}) {
    const path = usePathname();
    const item =
        "flex shrink-0 items-center justify-between gap-2 rounded-full px-4 py-2 text-sm transition-colors lg:rounded-xl lg:px-4 lg:py-3";
    return (
        <aside className="flex w-full flex-[1_1_240px] flex-col gap-4 lg:sticky lg:top-24 lg:max-w-72 lg:self-start lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-5 lg:shadow-sm">
            {card && (
                <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 lg:flex-col lg:border-0 lg:bg-transparent lg:p-0 lg:pb-2 lg:text-center">
                    <Avatar src={card.avatar} name={card.name} className="size-14 text-2xl lg:size-24 lg:text-4xl" />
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
            <nav aria-label="เมนูบัญชี">
                <ul className="flex gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0">
                    {ACCOUNT_SECTIONS.filter((s) => !hidden.includes(s.slug)).map((s) => {
                        const href = s.slug ? `/account/${s.slug}` : "/account";
                        const active = s.slug ? path.startsWith(href) : path === "/account";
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
                    {showBackOffice && (
                        <li className="shrink-0">
                            <Link href="/admin" className={cn(item, "text-foreground/80 hover:bg-muted lg:bg-muted/50")}>
                                <span className="flex items-center gap-2">
                                    <Database aria-hidden="true" className="size-4" />
                                    จัดการหลังบ้าน
                                </span>
                                <ChevronRight aria-hidden="true" className="hidden size-4 opacity-60 lg:block" />
                            </Link>
                        </li>
                    )}
                    <li className="shrink-0 lg:mt-2">
                        <form action={signOut}>
                            <button
                                type="submit"
                                className={cn(
                                    item,
                                    "w-full bg-destructive/10 font-medium text-destructive hover:bg-destructive/15",
                                )}
                            >
                                ออกจากระบบ
                                <LogOut aria-hidden="true" className="hidden size-4 lg:block" />
                            </button>
                        </form>
                    </li>
                </ul>
            </nav>
        </aside>
    );
}
