import { Download, Plus, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

/**
 * ชิ้นส่วนกลางของทุกหน้าหลังบ้าน (app/admin/**) — หน้าตาชุดเดียวกับ Dashboard (components/features/admin/dashboard/)
 * การ์ด = rounded-2xl + เงาบาง · หัวหน้าบรรทัดเดียว · ปุ่ม/ช่องค้นหาแบบเม็ดยาสูง 40px
 */

/** หัวหน้าของแต่ละหน้า: ชื่อ (ตัวหนา) + คำอธิบายสั้น | ปุ่มด้านขวา — แบบเดียวกับหัว Dashboard */
export function AdminHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
    return (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

/** กรอบการ์ดมาตรฐานของหลังบ้าน (ใช้ซ้ำในหน้าที่ไม่ได้ใช้ DashCard) */
export const ADMIN_CARD = "rounded-2xl border border-border bg-card shadow-sm";

// prop guide = ชื่อจุดให้ปุ่ม "พาไปดู" ในคู่มือไฮไลต์ (ใส่เป็น data-guide) · ต้องตรงกับ target ใน src/content/guides (scripts/check-guides.mjs ตรวจ)

export function NewButton({ href, label = "เพิ่มใหม่", guide }: { href: string; label?: string; guide?: string }) {
    return (
        <Link href={href} className={buttonVariants({ size: "sm" })} data-guide={guide}>
            <Plus aria-hidden="true" />
            {label}
        </Link>
    );
}

export function ExportButton({ href, guide }: { href: string; guide?: string }) {
    return (
        <a href={href} className={buttonVariants({ size: "sm", variant: "outline" })} data-guide={guide}>
            <Download aria-hidden="true" />
            ส่งออก CSV
        </a>
    );
}

/** ค้นหา/กรองด้วย GET form — ไม่ต้องใช้ JS, URL แชร์ได้ */
export function SearchBar({
    q,
    placeholder = "ค้นหา",
    children,
    guide,
}: {
    q?: string;
    placeholder?: string;
    children?: ReactNode;
    guide?: string;
}) {
    return (
        <form className="mb-4 flex flex-wrap items-center gap-2" role="search">
            <label className="relative min-w-60 flex-1" data-guide={guide}>
                <span className="sr-only">{placeholder}</span>
                <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <input
                    name="q"
                    defaultValue={q}
                    placeholder={placeholder}
                    className="h-10 w-full rounded-full border border-input bg-card ps-10 pe-4 text-sm shadow-sm"
                />
            </label>
            {children}
            <button type="submit" className={buttonVariants({ size: "sm" })}>
                ค้นหา
            </button>
        </form>
    );
}

export function Select({
    name,
    value,
    options,
    label,
    guide,
}: {
    name: string;
    value?: string;
    options: { value: string; label: string }[];
    label: string;
    guide?: string;
}) {
    return (
        <label className="text-sm" data-guide={guide}>
            <span className="sr-only">{label}</span>
            <select
                name={name}
                defaultValue={value ?? ""}
                className="h-10 rounded-full border border-input bg-card px-4 shadow-sm"
            >
                <option value="">{label}: ทั้งหมด</option>
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

export interface Column<T> {
    label: string;
    cell: (row: T) => ReactNode;
    className?: string;
}

export function DataTable<T>({
    rows,
    columns,
    rowHref,
    empty = "ไม่มีข้อมูล",
}: {
    rows: T[];
    columns: Column<T>[];
    rowHref?: (row: T) => string;
    empty?: string;
}) {
    if (!rows.length)
        return (
            <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                {empty}
            </p>
        );
    // ตารางชุดเดียว: คอม/แท็บเล็ต (md ขึ้นไป) = ตารางปกติ · มือถือ (max-md) = CSS จัดแต่ละแถวเป็นการ์ด
    //   ช่องแรก = หัวการ์ด · ช่องที่มีชื่อคอลัมน์ = "ชื่อ ... ค่า" (ชื่อมาจาก data-label) · ช่องไม่มีชื่อ (ปุ่มจัดการ) อยู่ท้ายการ์ด
    //   ไม่ render ซ้ำ 2 ชุด → ข้อความในหน้าไม่ซ้ำ (เทสต์/โปรแกรมอ่านจอเจอแค่ที่เดียว)
    return (
        <div className="md:overflow-x-auto md:rounded-2xl md:border md:border-border md:bg-card md:shadow-sm">
            <table className="w-full text-sm md:min-w-[640px]">
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground max-md:hidden">
                    <tr>
                        {columns.map((c) => (
                            <th key={c.label} scope="col" className={cn("px-4 py-2.5 font-medium", c.className)}>
                                {c.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="max-md:grid max-md:gap-3 md:divide-y md:divide-border">
                    {rows.map((row, i) => (
                        <tr
                            key={i}
                            className="transition hover:bg-muted/40 max-md:flex max-md:flex-col max-md:gap-1.5 max-md:rounded-2xl max-md:border max-md:border-border max-md:bg-card max-md:p-4 max-md:shadow-sm max-md:hover:bg-card"
                        >
                            {columns.map((c, j) => (
                                <td
                                    key={c.label}
                                    data-label={c.label}
                                    className={cn(
                                        "px-4 py-2.5 align-top max-md:p-0",
                                        j === 0
                                            ? "max-md:mb-1 max-md:font-medium max-md:wrap-break-word"
                                            : c.label
                                              ? "max-md:flex max-md:min-w-0 max-md:items-start max-md:justify-between max-md:gap-4 max-md:text-right max-md:wrap-break-word max-md:before:shrink-0 max-md:before:text-left max-md:before:text-xs max-md:before:leading-5 max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]"
                                              : "max-md:mt-2 max-md:border-t max-md:border-border max-md:pt-3 max-md:empty:hidden",
                                        c.className,
                                    )}
                                >
                                    {j === 0 && rowHref ? (
                                        <Link href={rowHref(row)} className="font-medium text-primary hover:underline">
                                            {c.cell(row)}
                                        </Link>
                                    ) : (
                                        c.cell(row)
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function Pager({
    meta,
    params,
}: {
    meta: { page: number; totalPages: number; total: number };
    params: Record<string, string | undefined>;
}) {
    if (meta.totalPages <= 1)
        return <p className="mt-3 text-xs text-muted-foreground">ทั้งหมด {meta.total.toLocaleString("th-TH")} รายการ</p>;
    const href = (page: number) =>
        `?${new URLSearchParams(Object.entries({ ...params, page: String(page) }).filter(([, v]) => v) as [string, string][])}`;
    return (
        <nav aria-label="แบ่งหน้า" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            {meta.page > 1 && (
                <Link href={href(meta.page - 1)} className="rounded-full border border-border bg-card px-4 py-1.5 shadow-sm transition hover:border-primary/50 hover:text-primary">
                    ก่อนหน้า
                </Link>
            )}
            <span className="text-muted-foreground">
                หน้า {meta.page}/{meta.totalPages} · {meta.total.toLocaleString("th-TH")} รายการ
            </span>
            {meta.page < meta.totalPages && (
                <Link href={href(meta.page + 1)} className="rounded-full border border-border bg-card px-4 py-1.5 shadow-sm transition hover:border-primary/50 hover:text-primary">
                    ถัดไป
                </Link>
            )}
        </nav>
    );
}

const TONES: Record<string, "pink" | "lavender" | "mint" | "peach" | "neutral"> = {
    active: "mint",
    delivered: "mint",
    approved: "mint",
    published: "mint",
    successful: "mint",
    resolved: "mint",
    fulfilled: "mint",
    true: "mint",
    pending: "peach",
    processing: "lavender",
    paid: "lavender",
    reviewing: "lavender",
    in_progress: "lavender",
    open: "peach",
    submitted: "peach",
    draft: "neutral",
    rejected: "neutral",
    expired: "neutral",
    cancelled: "neutral",
    failed: "neutral",
    archived: "neutral",
    false: "neutral",
    out_of_stock: "peach",
    banned: "pink",
};
export function StatusBadge({ value, label }: { value: string | boolean | null | undefined; label?: string }) {
    const v = String(value);
    return <Badge tone={TONES[v] ?? "neutral"}>{label ?? (value === true ? "เปิด" : value === false ? "ปิด" : v)}</Badge>;
}

/**
 * สตางค์ → "฿1,234" สำหรับตารางหลังบ้าน · รองรับค่าติดลบ ("-฿205") เช่น ยอดหักในประวัติกระเป๋าเงิน/กำไรติดลบ
 * (formatTHB รับแค่ค่าบวก — เดิมเจอยอดติดลบแล้วหน้าลูกค้าพังทั้งหน้า)
 */
export const thb = (satang: number | null | undefined) =>
    satang === null || satang === undefined
        ? "—"
        : satang < 0
          ? `-${formatTHB(-satang)}`
          : formatTHB(satang);
export const dt = (iso: string | null | undefined) =>
    iso
        ? new Date(iso).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" })
        : "—";

export type SP = Promise<Record<string, string | string[] | undefined>>;
export function flat(sp: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
    // ตัดค่าว่างจากฟอร์ม GET ออก เพื่อไม่ให้ validation ของตัวกรองล้ม
    return Object.fromEntries(
        Object.entries(sp)
            .map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
            .filter(([, v]) => v !== undefined && v !== ""),
    );
}
