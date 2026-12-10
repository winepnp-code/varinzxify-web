import { CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { cn } from "@/lib/utils";
import type { WorkSection, WorkTone } from "@api/modules/admin/worklist.service";

const TONE: Record<WorkTone, string> = {
    danger: "bg-destructive/12 text-destructive",
    warning: "bg-pastel-peach text-warning",
    info: "bg-pastel-sky text-secondary-foreground",
    success: "bg-pastel-mint text-success",
    neutral: "bg-muted text-muted-foreground",
};

/** สีหัวการ์ดแต่ละหมวด */
const ACCENT: Record<WorkSection["key"], string> = {
    approvals: "bg-pastel-peach",
    to_deliver: "bg-pastel-sky",
    made_to_order: "bg-pastel-lavender",
    preorder: "bg-pastel-pink",
    low_stock: "bg-pastel-peach",
    stuck_stock: "bg-pastel-lavender",
    best_sellers: "bg-pastel-mint",
    storage: "bg-pastel-peach",
};

const ago = (iso: string | null) => {
    if (!iso) return null;
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (m < 60) return `${m} นาที`;
    const h = Math.round(m / 60);
    return h < 48 ? `${h} ชม.` : `${Math.round(h / 24)} วัน`;
};

/** แถบสรุปตัวเลข กดแล้วเลื่อนไปหมวดนั้น */
export function WorkSummary({ sections }: { sections: WorkSection[] }) {
    // ของค้างสต๊อกแสดงในแถบสรุปด้วย (แจ้งเตือนหลังบ้าน ← api worklist.service)
    const shown = sections.filter((s) => s.key !== "best_sellers");
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {shown.map((s) => (
                <li key={s.key}>
                    <a
                        href={`#work-${s.key}`}
                        className={cn(
                            "flex h-full items-center gap-3 rounded-xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md",
                            s.total > 0 ? "border-primary/30 bg-card" : "border-border bg-card/60",
                        )}
                    >
                        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", ACCENT[s.key])}>
                            <AppIcon name={s.icon} className="size-5" />
                        </span>
                        <span className="min-w-0">
                            <span
                                className={cn(
                                    "block font-display text-2xl tabular-nums",
                                    s.total > 0 ? "text-foreground" : "text-muted-foreground",
                                )}
                            >
                                {s.total}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">{s.title}</span>
                        </span>
                    </a>
                </li>
            ))}
        </ul>
    );
}

/** การ์ดงานค้างแต่ละหมวด — ทุกรายการกดไปหน้าจัดการได้ จัดการเสร็จแล้วหายเอง */
export function Worklist({ sections }: { sections: WorkSection[] }) {
    const pending = sections.filter((s) => s.key !== "best_sellers" && s.key !== "stuck_stock");
    const allDone = pending.every((s) => s.total === 0);
    return (
        <div className="flex flex-col gap-4">
            {allDone && (
                <p className="flex items-center gap-3 rounded-xl bg-pastel-mint p-4 text-success">
                    <CheckCircle2 className="size-6" aria-hidden="true" />
                    <span>
                        <b className="block">งานเสร็จหมดแล้ว</b>
                        <span className="text-sm">ไม่มีรายการรออนุมัติ รอส่งมอบ หรือสต๊อกที่ต้องเติม</span>
                    </span>
                </p>
            )}
            <div className="grid gap-4 lg:grid-cols-2">
                {sections.map((s) => (
                    <section
                        key={s.key}
                        id={`work-${s.key}`}
                        aria-labelledby={`work-${s.key}-title`}
                        className="flex scroll-mt-6 flex-col overflow-hidden rounded-xl border border-border bg-card"
                    >
                        <header className={cn("flex items-center gap-3 px-4 py-3", ACCENT[s.key])}>
                            <AppIcon name={s.icon} className="size-5 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <h2 id={`work-${s.key}-title`} className="text-base font-semibold">
                                    {s.title}
                                    {s.total > 0 && (
                                        <span className="ms-2 rounded-full bg-card px-2 py-0.5 text-xs tabular-nums">
                                            {s.total}
                                        </span>
                                    )}
                                </h2>
                                <p className="truncate text-xs text-muted-foreground">{s.hint}</p>
                            </div>
                            <Link href={s.href} className="shrink-0 text-xs text-primary hover:underline">
                                ดูทั้งหมด
                            </Link>
                        </header>
                        {s.items.length === 0 ? (
                            <p className="flex items-center gap-2 px-4 py-5 text-sm text-muted-foreground">
                                <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                                {s.key === "best_sellers"
                                    ? "ยังไม่มียอดขายใน 7 วัน"
                                    : s.key === "stuck_stock"
                                      ? "ไม่มีของค้างสต๊อก"
                                      : "ไม่มีงานค้าง"}
                            </p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {s.items.map((it) => (
                                    <li key={it.id}>
                                        <Link
                                            href={it.href}
                                            className="group flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/50"
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium group-hover:text-primary">
                                                    {it.title}
                                                </span>
                                                {(it.detail || it.at) && (
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {[it.detail, it.at && `${ago(it.at)}ที่แล้ว`]
                                                            .filter(Boolean)
                                                            .join(" · ")}
                                                    </span>
                                                )}
                                            </span>
                                            <span
                                                className={cn(
                                                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                                                    TONE[it.tone],
                                                )}
                                            >
                                                {it.status}
                                            </span>
                                            <ChevronRight
                                                className="size-4 shrink-0 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </li>
                                ))}
                                {s.total > s.items.length && (
                                    <li className="px-4 py-2 text-xs text-muted-foreground">
                                        และอีก {s.total - s.items.length} รายการ —{" "}
                                        <Link href={s.href} className="text-primary hover:underline">
                                            ดูทั้งหมด
                                        </Link>
                                    </li>
                                )}
                            </ul>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}
