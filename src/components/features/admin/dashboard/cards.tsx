import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { chartColor, smoothPath } from "./chart-utils";

/**
 * การ์ดพื้นฐานของ Dashboard หลังบ้าน (app/admin/page.tsx)
 * DashCard = กรอบการ์ด + หัวข้อ + ลิงก์ "ดูทั้งหมด" · KpiCard = การ์ดตัวเลข + กราฟคลื่น (แบบรูปอ้างอิงของเจ้าของ)
 */
export function DashCard({
    title,
    hint,
    action,
    order = 0,
    className,
    children,
}: {
    title: string;
    hint?: string;
    /** ลิงก์มุมขวาบน เช่น ดูทั้งหมด */
    action?: { href: string; label: string };
    /** ลำดับการเลื่อนขึ้นตอนเปิดหน้า */
    order?: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            style={{ "--i": order } as CSSProperties}
            className={cn("vz-dash-in flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm", className)}
        >
            <header className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
                {action && (
                    <Link href={action.href} className="shrink-0 text-xs font-medium text-primary hover:underline">
                        {action.label}
                    </Link>
                )}
            </header>
            {children}
        </section>
    );
}

/** ป้ายเปลี่ยนแปลง ▲ 12% / ▼ 5% เทียบเมื่อวาน */
export function Delta({ pct, label = "จากเมื่อวาน" }: { pct: number | null; label?: string }) {
    if (pct === null || !Number.isFinite(pct))
        return <span className="text-xs text-muted-foreground">ยังไม่มีข้อมูลเทียบ</span>;
    const up = pct >= 0;
    const Icon = up ? ArrowUpRight : ArrowDownRight;
    return (
        <span className="flex items-center gap-1 text-xs">
            <span
                className={cn(
                    "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
                    up ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive",
                )}
            >
                <Icon className="size-3" aria-hidden="true" />
                {Math.abs(pct).toFixed(pct !== 0 && Math.abs(pct) < 10 ? 1 : 0)}%
            </span>
            <span className="text-muted-foreground">{label}</span>
        </span>
    );
}

/**
 * การ์ดตัวเลข: ไอคอน + ตัวเลขใหญ่ + % เทียบเมื่อวาน + กราฟคลื่นที่ขอบล่าง
 * series ว่าง/ไม่มี → แถบสัดส่วนแทน (เทียบกับเมื่อวาน) แบบรูปอ้างอิงที่ 2
 */
export function KpiCard({
    id,
    label,
    value,
    icon: Icon,
    color,
    delta,
    series,
    meter,
    order = 0,
}: {
    /** ใช้ตั้ง id ของ gradient (ห้ามซ้ำในหน้า) */
    id: string;
    label: string;
    value: string;
    icon: LucideIcon;
    /** ลำดับสีกราฟ 0–5 (chartColor) */
    color: number;
    delta: number | null;
    series?: number[];
    /** 0–1 สำหรับแถบเมื่อไม่มีกราฟคลื่น */
    meter?: number;
    order?: number;
}) {
    const c = chartColor(color);
    const W = 300;
    const H = 64;
    const max = Math.max(...(series ?? [0]), 1);
    const pts: [number, number][] = (series ?? []).map((v, i, a) => [
        a.length === 1 ? W : Math.round((i / (a.length - 1)) * W),
        Math.round(H - 8 - (v / max) * (H - 18)),
    ]);
    const line = smoothPath(pts);
    const wave = series && series.length > 1;
    return (
        <article
            style={{ "--i": order, color: c } as CSSProperties}
            className="vz-dash-in relative flex min-h-40 flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm"
        >
            <div className="relative z-10 flex items-start gap-3">
                <span
                    className="grid size-11 shrink-0 place-items-center rounded-xl"
                    style={{ background: `color-mix(in oklab, ${c} 14%, var(--card))` }}
                    aria-hidden="true"
                >
                    <Icon className="size-5" />
                </span>
                <div className="min-w-0 text-foreground">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="font-display text-2xl font-semibold tabular-nums leading-tight sm:text-[1.7rem]">
                        {value}
                    </p>
                </div>
            </div>
            <div className="relative z-10 mt-2">
                <Delta pct={delta} />
            </div>
            {wave ? (
                <svg
                    viewBox={`0 0 ${W} ${H}`}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id={`kpi-${id}`} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
                        </linearGradient>
                    </defs>
                    <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#kpi-${id})`} />
                    <path
                        d={line}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            ) : (
                <div
                    className="mt-auto h-1.5 overflow-hidden rounded-full"
                    style={{ background: `color-mix(in oklab, ${c} 18%, transparent)` }}
                >
                    <div
                        className="vz-dash-bar h-full rounded-full"
                        style={{
                            width: `${Math.round(Math.min(1, Math.max(0.04, meter ?? 0)) * 100)}%`,
                            background: c,
                        }}
                    />
                </div>
            )}
        </article>
    );
}
