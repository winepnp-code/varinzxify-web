"use client";

import { Search, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { currentCatalog, type StoreShortcuts } from "@/lib/channels";
import { cn } from "@/lib/utils";

export function StoreSearch({ shortcuts, bottom = false }: { shortcuts: StoreShortcuts; bottom?: boolean }) {
    const path = usePathname();
    const catalog = currentCatalog(path, shortcuts);
    if (!catalog && !shortcuts.topup) return null;

    const label = catalog ? `ค้นหา${catalog.label}` : "เติมเงิน";
    const Icon = catalog ? Search : Wallet;
    return (
        <Link
            data-search-shortcut
            href={catalog?.search ?? "/topup"}
            aria-label={label}
            className={cn(
                "shrink-0 rounded-full hover:bg-muted",
                bottom
                    ? "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]"
                    : "grid size-11 place-items-center",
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
            {bottom && (catalog ? "ค้นหา" : label)}
        </Link>
    );
}
