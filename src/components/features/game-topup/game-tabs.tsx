import { Gamepad2 } from "lucide-react";
import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { ROBUX_LINK } from "@/lib/channels";
import { cn } from "@/lib/utils";

/** แท็บแยก Robux กับค่ายเกมอื่น ← หน้า /games และ /games/robux (แสดงเฉพาะตอน Robux เปิดขาย) */
export function GameTabs({ current }: { current: "robux" | "games" }) {
    const tab = "flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-medium transition-colors";
    const look = (on: boolean) => cn(tab, on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground");
    return (
        <nav aria-label="เลือกหมวดเติมเกม" className="mt-4 grid max-w-md grid-cols-2 gap-1 rounded-full border border-border bg-card p-1">
            <Link href={ROBUX_LINK.href} aria-current={current === "robux" ? "page" : undefined} className={look(current === "robux")}>
                <AppIcon name={ROBUX_LINK.icon} className="size-5 shrink-0" />
                Robux
            </Link>
            <Link href="/games" aria-current={current === "games" ? "page" : undefined} className={look(current === "games")}>
                <Gamepad2 className="size-5 shrink-0" aria-hidden="true" />
                ค่ายเกมอื่น
            </Link>
        </nav>
    );
}
