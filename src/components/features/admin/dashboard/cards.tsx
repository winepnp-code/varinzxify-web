import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { smoothPath } from "./chart-utils";

/**
 * การ์ดพื้นฐานของ Dashboard หลังบ้าน (app/admin/page.tsx) — ขนาดกะทัดรัด ให้ภาพรวมจบในจอเดียว
 * DashCard = กรอบการ์ด + หัวข้อ + ลิงก์ "ดูทั้งหมด" · KpiCard = ตัวเลขสำคัญ + กราฟเส้นเล็กด้านขวา
 */
export function DashCard({
    title,
    hint,
    action,
    extra,
    order = 0,
    className,
    children,
}: {
    title: string;
    hint?: string;
    /** ลิงก์มุมขวาบน เช่น ดูทั้งหมด */
    action?: { href: string; label: string };
    /** ส่วนเสริมมุมขวาบน (เช่น คำอธิบายเส้นกราฟ) */
    extra?: ReactNode;
    /** ลำดับการเลื่อนขึ้นตอนเปิดหน้า */
    order?: number;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            style={{ "--i": order } as CSSProperties}
            className={cn(
                "vz-dash-in flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm",
                className,
            )}
        >
            <header className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <div className="min-w-0">
                    <h2 className="text-base font-semibold tracking-tight">{title}</h2>
                    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                </div>
                <div className="flex items-center gap-3">
                    {extra}
                    {action && (
                        <Link href={action.href} className="shrink-0 text-xs font-medium text-primary hover:underline">
                            {action.label}
                        </Link>
                    )}
                </div>
            </header>
            {children}
        </section>
    );
}

/**
 * ป้ายเปลี่ยนแปลง ▲ 12% / ▼ 5% (สีสถานะใช้บอก "ดี/ไม่ดี" เท่านั้น ไม่ใช้เป็นสีเส้นกราฟ)
 * inverse = ตัวเลขที่ "ลดลงคือดี" เช่น ส่วนลด/ต้นทุน → ขึ้นเป็นสีแดง ลงเป็นสีเขียว
 */
export function Delta({
    pct,
    label = "จากเมื่อวาน",
    inverse = false,
}: {
    pct: number | null;
    label?: string;
    inverse?: boolean;
}) {
    if (pct === null || !Number.isFinite(pct))
        return <span className="text-xs text-muted-foreground">ยังไม่มีข้อมูลเทียบ</span>;
    const up = pct >= 0;
    const Icon = up ? ArrowUpRight : ArrowDownRight;
    return (
        <span className="flex min-w-0 items-center gap-1 text-xs">
            <span
                className={cn(
                    "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
                    up !== inverse ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive",
                )}
            >
                <Icon className="size-3" aria-hidden="true" />
                {Math.abs(pct).toFixed(pct !== 0 && Math.abs(pct) < 10 ? 1 : 0)}%
            </span>
            <span className="truncate text-muted-foreground">{label}</span>
        </span>
    );
}

/** กราฟเส้นเล็ก (sparkline): เส้นไล่สีธีม + พื้นจาง + จุดปลายเส้น (ค่าล่าสุด) */
function Sparkline({ id, data }: { id: string; data: number[] }) {
    const W = 120;
    const H = 44;
    const max = Math.max(...data, 1);
    const pts: [number, number][] = data.map((v, i, a) => [
        Math.round((i / Math.max(a.length - 1, 1)) * (W - 6)) + 3,
        Math.round(H - 4 - (v / max) * (H - 10)),
    ]);
    const line = smoothPath(pts);
    const first = pts[0]!;
    const last = pts[pts.length - 1]!;
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="-mb-1 hidden h-9 w-24 shrink-0 overflow-visible sm:block" aria-hidden="true">
            <defs>
                <linearGradient id={`spk-l-${id}`} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stopColor="var(--vz-line-end)" />
                    <stop offset="100%" stopColor="var(--vz-c1)" />
                </linearGradient>
                <linearGradient id={`spk-f-${id}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--vz-c1)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--vz-c1)" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path
                d={`${line} L${last[0]} ${H} L${first[0]} ${H} Z`}
                fill={`url(#spk-f-${id})`}
                className="vz-dash-fade"
            />
            <path
                d={line}
                pathLength={1}
                fill="none"
                stroke={`url(#spk-l-${id})`}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="vz-dash-draw"
            />
            <circle cx={last[0]} cy={last[1]} r="3" fill="var(--vz-c1)" stroke="var(--card)" strokeWidth="1.5" />
        </svg>
    );
}

/**
 * การ์ดตัวเลข (ขนาดเล็ก): ไอคอน + ชื่อ / ตัวเลขใหญ่ / % เทียบเมื่อวาน · ขวา = กราฟเส้น 14 วัน
 * ไม่มี series → แถบสัดส่วนเทียบเมื่อวานใต้ตัวเลข
 */
export function KpiCard({
    id,
    label,
    value,
    icon: Icon,
    delta,
    series,
    meter,
    deltaLabel,
    inverse,
    order = 0,
}: {
    /** ใช้ตั้ง id ของ gradient (ห้ามซ้ำในหน้า) */
    id: string;
    label: string;
    value: string;
    icon: LucideIcon;
    delta: number | null;
    series?: number[];
    /** 0–1 สำหรับแถบเมื่อไม่มีกราฟเส้น */
    meter?: number;
    /** ข้อความต่อท้าย % (ค่าเริ่มต้น "จากเมื่อวาน") */
    deltaLabel?: string;
    /** ลดลงคือดี (ส่วนลด/ต้นทุน) */
    inverse?: boolean;
    order?: number;
}) {
    const spark = series && series.length > 1 ? series : null;
    return (
        <article
            style={{ "--i": order } as CSSProperties}
            className="vz-dash-in flex min-w-0 flex-col gap-1 rounded-2xl border border-border bg-card p-4 shadow-sm"
        >
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{label}</span>
            </p>
            {/* ตัวเลขซ้าย · กราฟเส้นเล็กขวา */}
            <div className="flex min-w-0 items-end justify-between gap-2">
                <p className="truncate py-0.5 font-display text-xl font-semibold leading-snug tabular-nums sm:text-2xl">{value}</p>
                {spark && <Sparkline id={id} data={spark} />}
            </div>
            <Delta pct={delta} label={deltaLabel} inverse={inverse} />
            {!spark && meter !== undefined && (
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                        className="vz-dash-bar h-full rounded-full bg-primary"
                        style={{ width: `${Math.round(Math.min(1, Math.max(0.04, meter)) * 100)}%` }}
                    />
                </div>
            )}
        </article>
    );
}
