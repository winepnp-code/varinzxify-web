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

/**
 * แถบงานค้างแบบบรรทัดเดียว (Dashboard /admin) — ป้ายเล็ก "ไอคอน ชื่อ จำนวน"
 * งานที่มีค้างขึ้นก่อนและเด่น · งานที่เป็น 0 จางลง · กดแล้วเปิดรายละเอียดด้านล่าง (base = ลิงก์ที่มี ?work=1)
 * extra = ป้ายเพิ่มที่ไม่ได้มาจาก worklist (เช่น คำขอใบกำกับภาษี)
 */
export function WorkSummary({
    sections,
    base,
    extra = [],
}: {
    sections: WorkSection[];
    base: string;
    extra?: { key: string; title: string; total: number; icon: string }[];
}) {
    // ของค้างสต๊อกแสดงด้วย (แจ้งเตือนหลังบ้าน ← api worklist.service) · สินค้าขายดีไม่ใช่งานค้าง
    const shown = [
        ...sections.filter((s) => s.key !== "best_sellers").map((s) => ({ ...s, accent: ACCENT[s.key] })),
        ...extra.map((e) => ({ ...e, accent: "bg-pastel-sky" })),
    ];
    // แสดงเป็นป้ายเฉพาะหมวดที่มีงานค้าง · หมวดที่เป็น 0 รวมเป็นข้อความเดียว (ให้จบในบรรทัดเดียว)
    const busyList = shown.filter((s) => s.total > 0);
    const idle = shown.filter((s) => s.total === 0);
    const busy = busyList.reduce((n, s) => n + s.total, 0);
    return (
        <nav aria-label="งานค้าง" className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-sm font-medium">
                {busy > 0 ? (
                    <>
                        งานค้าง <b className="tabular-nums text-primary">{busy}</b>
                    </>
                ) : (
                    <span className="flex items-center gap-1.5 text-success">
                        <CheckCircle2 className="size-4" aria-hidden="true" /> งานเสร็จหมดแล้ว
                    </span>
                )}
            </span>
            {busyList.map((s) => (
                <a
                    key={s.key}
                    href={`${base}#work-${s.key}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-card py-1 ps-1 pe-1.5 text-xs font-medium shadow-sm transition hover:border-primary/60"
                >
                    <span className={cn("grid size-6 place-items-center rounded-full", s.accent)}>
                        <AppIcon name={s.icon} className="size-3.5" />
                    </span>
                    {s.title}
                    <span className="rounded-full bg-primary px-1.5 text-primary-foreground tabular-nums">{s.total}</span>
                </a>
            ))}
            {idle.length > 0 && (
                <a
                    href={`${base}#work-all`}
                    title={idle.map((s) => s.title).join(" · ")}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                    <CheckCircle2 className="size-3.5 text-success" aria-hidden="true" />
                    อีก {idle.length} หมวดไม่มีค้าง
                </a>
            )}
        </nav>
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
                        className="flex scroll-mt-6 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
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
