"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { readSecretaryFinancial } from "@/app/actions/secretary";
import { money } from "@/components/features/admin/dashboard/chart-utils";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";
import type { SalesPeriod, SecretaryFinancial } from "@/lib/secretary";

const periods = {
    today: "วันนี้",
    yesterday: "เมื่อวาน",
    week: "7 วันรวมวันนี้",
    month: "เดือนนี้",
} as const;

// ตัวเลขอยู่เฉพาะในการ์ดหลังยืนยัน ไม่เก็บในข้อความสนทนาที่อาจส่งให้ AI
export default function SalesSummary({ initial = "today" }: { initial?: SalesPeriod }) {
    const [period, setPeriod] = useState(initial);
    const [report, setReport] = useState<SecretaryFinancial | null>(null);
    const [pending, run] = useTransition();

    function open() {
        run(async () => {
            if (
                !(await confirm({
                    title: `ดูยอดขาย${periods[period]}?`,
                    description: "จะแสดงยอดขาย กำไรขั้นต้น และจำนวนออเดอร์ในหน้านี้ ต้องยืนยัน 2FA แล้วจึงเปิดดูได้",
                    confirmText: "เปิดดู",
                }))
            )
                return;
            const result = await readSecretaryFinancial(period);
            if (result.ok) setReport(result.data);
            else toast.error(result.error);
        });
    }

    return (
        <div className="space-y-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
                <select
                    aria-label="ช่วงเวลารายงานยอดขาย"
                    value={period}
                    disabled={pending}
                    onChange={(event) => {
                        setReport(null);
                        setPeriod(event.target.value as SalesPeriod);
                    }}
                    className="rounded-xl border border-input bg-background px-3 py-2 text-sm"
                >
                    {Object.entries(periods).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    loading={pending}
                    onClick={report ? () => setReport(null) : open}
                >
                    <LockKeyhole aria-hidden="true" /> {report ? "ซ่อนยอดขาย" : "ยืนยันดูยอดขาย"}
                </Button>
            </div>
            {report && (
                <div className="space-y-2 rounded-xl border border-border bg-background p-3 text-sm">
                    <p className="text-xs text-muted-foreground">
                        {report.from === report.to ? report.to : `${report.from} – ${report.to}`} · เวลาไทย
                    </p>
                    <dl className="space-y-1 tabular-nums">
                        <div className="flex flex-wrap justify-between gap-2">
                            <dt>ยอดขาย</dt>
                            <dd className="font-medium">{money(report.sales)}</dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2">
                            <dt>กำไรขั้นต้น</dt>
                            <dd>{report.profit === null ? "—" : money(report.profit)}</dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2">
                            <dt>ชำระแล้ว</dt>
                            <dd>{report.orders} ออเดอร์</dd>
                        </div>
                    </dl>
                    <Link
                        className="inline-block text-primary underline underline-offset-4"
                        href={`/admin/reports?from=${report.from}&to=${report.to}`}
                    >
                        เปิดรายงานยอดขาย
                    </Link>
                </div>
            )}
        </div>
    );
}
