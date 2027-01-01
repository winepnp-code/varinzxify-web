"use client";

import { Search, Wallet } from "lucide-react";
import Link from "next/link";

import { useSitePath } from "@/lib/use-site-path";
import { currentCatalog, type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

/** prefetch = false ตอนยังไม่ล็อกอิน (ลิงก์พาไปหน้าล็อกอิน ไม่ต้องโหลดรอไว้) */
export function StoreSearch({ shortcuts, bottom = false, prefetch = true }: { shortcuts: StoreShortcuts; bottom?: boolean; prefetch?: boolean }) {
    const path = useSitePath();
    const catalog = currentCatalog(path, shortcuts);
    if (!catalog && !shortcuts.topup) return null;

    const label = catalog ? `ค้นหา${catalog.label}` : "เติมเงิน";
    const Icon = catalog ? Search : Wallet;
    return (
        <Link
            data-search-shortcut
            prefetch={prefetch ? undefined : false}
            href={catalog?.search ?? "/topup"}
            aria-label={label}
            className={cn(
                "shrink-0 rounded-full hover:bg-muted",
                bottom
                    ? "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]"
                    : "flex size-11 items-center justify-center gap-2 2xl:w-auto 2xl:border 2xl:border-border 2xl:bg-card 2xl:px-4",
            )}
            onClick={(event) => {
                if (
                    !catalog ||
                    catalog.href !== path ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                )
                    return;
                const input = document.getElementById("catalog-search");
                if (input) {
                    event.preventDefault();
                    input.focus();
                }
            }}
        >
            <Icon className="size-5" aria-hidden="true" />
            {!bottom && <span className="hidden text-sm text-muted-foreground 2xl:inline">{label}</span>}
            {bottom && (catalog ? "ค้นหา" : label)}
        </Link>
    );
}
