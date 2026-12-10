import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatTHB } from "@/lib/validators";
import { cn } from "@/lib/utils";

import { ORDER_STATUS } from "./order-list";
import type { OrderView } from "@api/modules/orders";

export type OrderTab = "" | "app" | "game" | "font";

/**
 * การ์ด "ประวัติสั่งซื้อ" ในหน้าบัญชี: แท็บกรองประเภท + ตาราง + แบ่งหน้า
 * ข้อมูล: GET /orders?kind=&page= (order.repository.ts listForUser) · เปลี่ยนแท็บ/หน้าด้วยลิงก์ ?tab=&page= (ไม่ต้องใช้ JS)
 */
export function OrderHistoryCard({
    orders,
    total,
    page,
    totalPages,
    tab,
    tabs,
}: {
    orders: OrderView[];
    total: number;
    page: number;
    totalPages: number;
    tab: OrderTab;
    tabs: { key: OrderTab; label: string }[];
}) {
    const href = (t: OrderTab, p = 1) => {
        const q = new URLSearchParams();
        if (t) q.set("tab", t);
        if (p > 1) q.set("page", String(p));
        const s = q.toString();
        return `/account${s ? `?${s}` : ""}#orders`;
    };
    const from = total ? (page - 1) * 5 + 1 : 0;
    const to = Math.min(page * 5, total);

    return (
        <section
            id="orders"
            aria-labelledby="orders-title"
            className="flex scroll-mt-24 flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
        >
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 id="orders-title" className="text-2xl">
                        ประวัติสั่งซื้อ
                    </h2>
                    <p className="text-sm text-muted-foreground">ทั้งหมด {total} รายการ</p>
                </div>
                <nav aria-label="กรองประเภทสินค้า" className="flex flex-wrap gap-1.5">
                    {tabs.map((t) => (
                        <Link
                            key={t.key || "all"}
                            href={href(t.key)}
                            scroll={false}
                            aria-current={t.key === tab ? "page" : undefined}
                            className={cn(
                                "rounded-full px-4 py-1.5 text-sm transition-colors",
                                t.key === tab
                                    ? "bg-primary/12 font-medium text-primary"
                                    : "bg-muted/60 text-muted-foreground hover:bg-muted",
                            )}
                        >
                            {t.label}
                        </Link>
                    ))}
                </nav>
            </header>

            {orders.length === 0 ? (
                <EmptyState title="ยังไม่มีคำสั่งซื้อในหมวดนี้" action={{ href: "/products", label: "เลือกซื้อสินค้า" }} />
            ) : (
                <div className="-mx-1 overflow-x-auto">
                    <table className="w-full min-w-[40rem] text-sm">
                        <thead>
                            <tr className="bg-muted/50 text-left text-xs text-muted-foreground">
                                <th scope="col" className="rounded-l-lg px-3 py-3 font-normal">
                                    เลขที่
                                </th>
                                <th scope="col" className="px-3 py-3 font-normal">
                                    สินค้า
                                </th>
                                <th scope="col" className="px-3 py-3 font-normal">
                                    วันที่
                                </th>
                                <th scope="col" className="px-3 py-3 text-right font-normal">
                                    ราคา
                                </th>
                                <th scope="col" className="px-3 py-3 font-normal">
                                    สถานะ
                                </th>
                                <th scope="col" className="rounded-r-lg px-3 py-3">
                                    <span className="sr-only">ดูรายละเอียด</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((o) => {
                                const s = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
                                const first = o.items[0];
                                const more = o.items.length - 1;
                                return (
                                    <tr key={o.id} className="border-b border-border last:border-0">
                                        <td className="px-3 py-3.5 font-medium tabular-nums">{o.order_no}</td>
                                        <td className="max-w-56 px-3 py-3.5">
                                            <span className="line-clamp-1">
                                                {first
                                                    ? `${first.variant.product.name} ${first.variant.name}`
                                                    : o.kind === "membership"
                                                      ? "สมาชิก VIP"
                                                      : "—"}
                                            </span>
                                            {more > 0 && (
                                                <span className="text-xs text-muted-foreground">และอีก {more} รายการ</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-3.5">
                                            {new Date(o.created_at).toLocaleDateString("th-TH", {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                            })}
                                        </td>
                                        <td className="px-3 py-3.5 text-right tabular-nums">{formatTHB(o.amount_satang)}</td>
                                        <td className="px-3 py-3.5">
                                            <Badge tone={s.tone}>{s.label}</Badge>
                                        </td>
                                        <td className="px-3 py-3.5 text-right">
                                            <Link
                                                href={`/account/orders/${o.id}`}
                                                className="whitespace-nowrap rounded-full border border-primary/40 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                                            >
                                                ดูรายละเอียด
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {total > 0 && (
                <footer className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                        แสดง {from}–{to} จาก {total} รายการ
                    </p>
                    {totalPages > 1 && (
                        <nav aria-label="หน้าประวัติสั่งซื้อ" className="flex items-center gap-1.5">
                            <PageLink href={href(tab, page - 1)} disabled={page <= 1} label="หน้าก่อน">
                                <ChevronLeft aria-hidden="true" className="size-4" />
                            </PageLink>
                            {pageNumbers(page, totalPages).map((n, i) =>
                                n === 0 ? (
                                    <span key={`gap-${i}`} className="px-1 text-muted-foreground">
                                        …
                                    </span>
                                ) : (
                                    <PageLink key={n} href={href(tab, n)} active={n === page} label={`หน้า ${n}`}>
                                        {n}
                                    </PageLink>
                                ),
                            )}
                            <PageLink href={href(tab, page + 1)} disabled={page >= totalPages} label="หน้าถัดไป">
                                <ChevronRight aria-hidden="true" className="size-4" />
                            </PageLink>
                        </nav>
                    )}
                </footer>
            )}
        </section>
    );
}

/** เลขหน้าที่จะแสดง (0 = …) เช่น 1 … 4 5 6 … 10 */
function pageNumbers(page: number, total: number) {
    const set = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total));
    const sorted = [...set].sort((a, b) => a - b);
    return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1]! > 1 ? [0, n] : [n]));
}

function PageLink({
    href,
    disabled,
    active,
    label,
    children,
}: {
    href: string;
    disabled?: boolean;
    active?: boolean;
    label: string;
    children: React.ReactNode;
}) {
    const cls = "grid size-9 place-items-center rounded-lg text-sm font-medium tabular-nums";
    if (disabled)
        return (
            <span aria-disabled="true" aria-label={label} className={cn(cls, "bg-muted/40 text-muted-foreground/50")}>
                {children}
            </span>
        );
    return (
        <Link
            href={href}
            scroll={false}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(cls, active ? "bg-primary text-primary-foreground" : "bg-muted/60 hover:bg-muted")}
        >
            {children}
        </Link>
    );
}
