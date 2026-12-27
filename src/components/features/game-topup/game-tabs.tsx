import { Gamepad2 } from "lucide-react";
import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { cn } from "@/lib/utils";

/** แท็บ Robux กับเกมทั้งหมด (รวม Robux) ← หน้า /games และ /games/robux (แสดงเฉพาะตอน Robux เปิดขาย) */
export function GameTabs({ current }: { current: "robux" | "games" }) {
    const tab = "flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-medium transition-colors";
    const look = (on: boolean) => cn(tab, on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground");
    return (
        <nav aria-label="เลือกหมวดเติมเกม" className="mt-4 grid max-w-md grid-cols-2 gap-1 rounded-full border border-border bg-card p-1">
            <Link href="/games/robux" aria-current={current === "robux" ? "page" : undefined} className={look(current === "robux")}>
                <AppIcon name="brand:roblox" className="size-5 shrink-0" />
                Robux
            </Link>
            <Link href="/games" aria-current={current === "games" ? "page" : undefined} className={look(current === "games")}>
                <Gamepad2 className="size-5 shrink-0" aria-hidden="true" />
                เกมทั้งหมด
            </Link>
        </nav>
    );
}
