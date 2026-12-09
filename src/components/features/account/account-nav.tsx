"use client";

import { Database } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/app/actions/account";
import { cn } from "@/lib/utils";

import { ACCOUNT_SECTIONS } from "./account-sections";

export function AccountNav({ hidden = [], showBackOffice = false }: { hidden?: string[]; showBackOffice?: boolean }) {
    const path = usePathname();
    return (
        <nav aria-label="เมนูบัญชี" className="w-full flex-[1_1_220px] lg:max-w-60">
            <ul className="flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible">
                {ACCOUNT_SECTIONS.filter((s) => !hidden.includes(s.slug)).map((s) => {
                    const href = s.slug ? `/account/${s.slug}` : "/account";
                    const active = s.slug ? path.startsWith(href) : path === "/account";
                    return (
                        <li key={s.slug} className="shrink-0">
                            <Link
                                href={href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "block rounded-full px-4 py-2 text-sm lg:rounded-xl",
                                    active
                                        ? "bg-secondary font-medium text-secondary-foreground"
                                        : "text-muted-foreground hover:bg-muted",
                                )}
                            >
                                {s.label}
                            </Link>
                        </li>
                    );
                })}
                {showBackOffice && (
                    <li className="shrink-0">
                        <Link
                            href="/admin"
                            className="flex items-center gap-2 rounded-full px-4 py-2 text-sm hover:bg-muted lg:rounded-xl"
                        >
                            <Database aria-hidden="true" className="size-4" />
                            จัดการหลังบ้าน
                        </Link>
                    </li>
                )}
                <li className="shrink-0">
                    <form action={signOut}>
                        <button
                            type="submit"
                            className="w-full rounded-full px-4 py-2 text-left text-sm text-muted-foreground hover:bg-muted lg:rounded-xl"
                        >
                            ออกจากระบบ
                        </button>
                    </form>
                </li>
            </ul>
        </nav>
    );
}
