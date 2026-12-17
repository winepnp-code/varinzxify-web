"use client";

import { ChevronLeft, ChevronRight, Pencil, Wallet } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";

import { dashboardBalances } from "@/app/actions/admin";
import { Loader } from "@/components/ui/loaders/loader";
import { Sheet } from "@/components/ui/overlay";
import { money } from "./chart-utils";

type Result = Awaited<ReturnType<typeof dashboardBalances>>;

export default function BalanceDialog({
    children,
    viewerId,
    canEdit,
}: {
    children: ReactNode;
    viewerId: string;
    canEdit: boolean;
}) {
    const request = useRef(0);
    const [result, setResult] = useState<Result | null>(null);
    const [page, setPage] = useState(1);
    const meta = result?.ok ? result.data.meta : null;

    async function load(next: number) {
        const id = ++request.current;
        setPage(next);
        setResult(null);
        try {
            const response = await dashboardBalances(next);
            if (request.current === id) setResult(response);
        } catch {
            if (request.current === id) {
                setResult({ ok: false, code: "offline", message: "โหลดรายชื่อไม่ได้ กรุณาลองอีกครั้ง" });
            }
        }
    }

    return (
        <Sheet
            trigger={
                <button type="button" className="vz-wallet-summary group">
                    {children}
                </button>
            }
            onOpenChange={(open) => {
                if (open) void load(1);
                else {
                    // ไม่เก็บรายชื่อหรือรับผลที่ตอบกลับหลังปิดหน้าต่าง
                    request.current++;
                    setResult(null);
                }
            }}
            title={
                <span className="flex items-center gap-2">
                    <Wallet className="size-5 text-primary" aria-hidden="true" />
                    ยอดคงเหลือรายสมาชิก
                </span>
            }
            description="เฉพาะบัญชีที่มียอดคงเหลือ เรียงจากมากไปน้อย"
            className="vz-font w-[min(100vw,30rem)]"
            footer={
                meta && meta.totalPages > 1 ? (
                    <div className="flex w-full items-center justify-between text-sm">
                        <button
                            type="button"
                            className="vz-balance-action"
                            aria-label="หน้าก่อนหน้า"
                            disabled={page <= 1}
                            onClick={() => void load(page - 1)}
                        >
                            <ChevronLeft aria-hidden="true" />
                        </button>
                        <span>
                            หน้า {page} / {meta.totalPages} · {meta.total.toLocaleString("th-TH")} บัญชี
                        </span>
                        <button
                            type="button"
                            className="vz-balance-action"
                            aria-label="หน้าถัดไป"
                            disabled={page >= meta.totalPages}
                            onClick={() => void load(page + 1)}
                        >
                            <ChevronRight aria-hidden="true" />
                        </button>
                    </div>
                ) : undefined
            }
        >
            {!result ? (
                <div className="grid min-h-36 place-items-center">
                    <Loader size="sm" label="กำลังโหลดรายชื่อ" />
                </div>
            ) : !result.ok ? (
                <p role="alert" className="py-8 text-center text-sm">
                    {result.message}{" "}
                    <button type="button" className="text-primary underline" onClick={() => void load(page)}>
                        ลองอีกครั้ง
                    </button>
                </p>
            ) : result.data.items.length === 0 ? (
                <p role="status" className="py-8 text-center text-sm text-muted-foreground">
                    ยังไม่มีสมาชิกที่มียอดเงินคงเหลือ
                </p>
            ) : (
                <ul className="divide-y divide-border border-t border-border">
                    {result.data.items.map((row) => {
                        const name = row.username || row.display_name || row.customer_code;
                        const editable = canEdit && row.id !== viewerId;
                        return (
                            <li key={row.id} className="flex items-center gap-2 py-3 sm:gap-3">
                                <span
                                    aria-hidden="true"
                                    className="hidden size-9 shrink-0 place-items-center rounded-full bg-pastel-pink font-display font-medium text-primary uppercase min-[360px]:grid"
                                >
                                    {Array.from(name)[0]}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium wrap-anywhere">{name}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
                                        {row.customer_code}
                                    </p>
                                </div>
                                <span className="text-right font-display font-medium text-primary tabular-nums">
                                    {money(row.balance_satang)}
                                </span>
                                <Link
                                    className="vz-balance-action"
                                    prefetch={false}
                                    href={`/admin/customers/${row.id}#wallet`}
                                    aria-label={`${editable ? "แก้ไขยอดเงิน" : "ดูข้อมูล"} ${name}`}
                                >
                                    {editable ? <Pencil aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Sheet>
    );
}
