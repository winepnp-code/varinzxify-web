"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, RefreshCw } from "lucide-react";

import { readNethinatCredit } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatTHB } from "@/lib/validators/money";

const checkTime = new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Bangkok" });

/**
 * การ์ดยอดเครดิต Nethinat คงเหลือ บนหน้า /admin/line-stickers (เฉพาะผู้ดูแลสูงสุด)
 * อ่านยอด → action readNethinatCredit → API GET /admin/line-stickers/connection/balance (nethinat.connection.ts)
 * ใช้ query key เดียวกับหน้าตั้งค่า (nethinat-settings.tsx) · อัปเดตทุก 1 นาทีขณะเปิดหน้า
 */
export function LineCreditCard({ configured, lowBalanceBaht }: { configured: boolean; lowBalanceBaht: number }) {
    const credit = useQuery({
        queryKey: ["admin", "nethinat-credit"],
        queryFn: async () => {
            const result = await readNethinatCredit();
            if (!result.ok) throw new Error(result.message);
            return result.data;
        },
        enabled: configured,
        refetchInterval: 60_000,
        refetchOnWindowFocus: true,
        retry: false,
        gcTime: 0,
    });
    const balanceSatang = credit.data ? Math.round(credit.data.balance * 100) : null;
    const low = balanceSatang !== null && lowBalanceBaht > 0 && balanceSatang <= lowBalanceBaht * 100;

    return (
        <section aria-labelledby="line-credit" aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="space-y-1">
                <h2 id="line-credit" className="text-sm text-muted-foreground">เครดิต Nethinat คงเหลือ</h2>
                {!configured && <p className="text-sm text-muted-foreground">ยังไม่ได้บันทึก API Key ของ Nethinat</p>}
                {balanceSatang !== null && (
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-2xl font-semibold tabular-nums">{formatTHB(balanceSatang)}</p>
                        {low && <Badge tone="peach">เครดิตใกล้หมด</Badge>}
                    </div>
                )}
                {credit.isLoading && <p className="text-sm text-muted-foreground">กำลังตรวจยอดเครดิต…</p>}
                {credit.error && <p className="text-sm text-destructive">{credit.error.message}</p>}
                {balanceSatang !== null && (
                    <p className="text-xs text-muted-foreground">ตรวจล่าสุด {checkTime.format(credit.dataUpdatedAt)} · อัปเดตทุก 1 นาที</p>
                )}
            </div>
            <div className="flex flex-wrap gap-2">
                {configured && (
                    <Button type="button" variant="ghost" size="sm" loading={credit.isFetching} onClick={() => void credit.refetch()}>
                        <RefreshCw aria-hidden="true" />เช็กยอดใหม่
                    </Button>
                )}
                {/* เปิดหน้าโปรไฟล์ของ Nethinat (เติมเครดิต/ดูประวัติ) ในแท็บใหม่ */}
                <a href="https://stickers.nethinatservice.com/profile" target="_blank" rel="noreferrer"
                    className={buttonVariants({ size: "sm" })}>
                    เปิดเว็บ Nethinat <ExternalLink aria-hidden="true" />
                </a>
            </div>
        </section>
    );
}
