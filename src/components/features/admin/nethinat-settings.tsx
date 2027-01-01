"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useTransition } from "react";

import { readNethinatCredit, saveNethinatConnection, testNethinatConnection } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

const creditQueryKey = ["admin", "nethinat-credit"] as const;
const checkTime = new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Bangkok" });

/** ตั้งคีย์และเช็กยอดเครดิตจาก /admin/line-stickers/connection ใน API */
export default function NethinatSettings({ configured: initial, lowBalanceBaht }: { configured: boolean; lowBalanceBaht: number }) {
    const queryClient = useQueryClient();
    const [configured, setConfigured] = useState(initial);
    const [saving, save] = useTransition();
    const [testing, test] = useTransition();
    const credit = useQuery({
        queryKey: creditQueryKey,
        queryFn: async () => {
            const result = await readNethinatCredit();
            if (!result.ok) throw new Error(result.message);
            return result.data;
        },
        enabled: configured && !saving && !testing,
        refetchInterval: 60_000,
        refetchOnWindowFocus: true,
        retry: false,
        gcTime: 0,
    });
    const connection = credit.data;
    const balanceSatang = connection ? Math.round(connection.balance * 100) : null;
    const low = balanceSatang !== null && lowBalanceBaht > 0 && balanceSatang <= lowBalanceBaht * 100;
    const rates = connection?.rates.toSorted((a, b) => a.coins - b.coins) ?? [];

    return (
        <section id="nethinat" className="mb-6 scroll-mt-24 space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg">Nethinat Partner API สำหรับสติกเกอร์ LINE</h2>
                <Badge tone={configured ? "mint" : "peach"}>{configured ? "บันทึกคีย์แล้ว" : "ยังไม่ได้ตั้งค่า"}</Badge>
            </div>
            <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const values = new FormData(form);
                    save(async () => {
                        const result = await saveNethinatConnection(values);
                        toast.result(result, "บันทึก API Key แล้ว");
                        if (result.ok) {
                            form.reset();
                            await queryClient.resetQueries({ queryKey: creditQueryKey });
                            setConfigured(true);
                        }
                    });
                }}
            >
                <label className="w-full space-y-1 text-sm sm:w-auto sm:flex-1">
                    <span>{configured ? "API Key ใหม่" : "API Key"}</span>
                    <Input name="api_key" type="password" autoComplete="new-password" minLength={16} maxLength={256} required />
                </label>
                <Button type="submit" loading={saving} disabled={testing}>บันทึกคีย์</Button>
                <Button
                    type="button"
                    variant="outline"
                    loading={testing}
                    disabled={!configured || saving || credit.isFetching}
                    onClick={() => test(async () => {
                        const result = await testNethinatConnection();
                        toast.result(result, "เชื่อมต่อ Nethinat สำเร็จ");
                        if (result.ok) queryClient.setQueryData(creditQueryKey, result.data);
                    })}
                >
                    ทดสอบและเช็กเครดิต
                </Button>
            </form>
            {configured && (
                <div className="space-y-1 rounded-xl border border-border p-4" aria-live="polite">
                    <p className="text-sm">เครดิต Nethinat คงเหลือ</p>
                    {balanceSatang !== null && (
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-2xl font-semibold tabular-nums">{formatTHB(balanceSatang)}</p>
                            {low && <Badge tone="peach">เครดิตใกล้หมด</Badge>}
                        </div>
                    )}
                    {credit.isLoading && <p className="text-sm text-muted-foreground">กำลังตรวจยอดเครดิต…</p>}
                    {credit.error && <p className="text-sm text-destructive">{credit.error.message}</p>}
                    {balanceSatang !== null && (
                        <p className="text-xs text-muted-foreground">
                            ตรวจล่าสุด {checkTime.format(credit.dataUpdatedAt)} · อัปเดตทุก 1 นาทีขณะเปิดหน้านี้
                        </p>
                    )}
                    <Link href="/admin/settings/telegram" className="inline-block text-sm text-primary hover:underline">ตั้งค่าการแจ้งเตือนใน Telegram</Link>
                </div>
            )}
            {rates.length > 0 && (
                <table className="w-full table-fixed border-collapse text-sm">
                    <caption className="pb-2 text-left font-medium">เรทตัวแทนเหรียญ LINE</caption>
                    <thead className="text-muted-foreground">
                        <tr className="border-b border-border">
                            <th scope="col" className="pb-2 text-left">เหรียญ</th>
                            <th scope="col" className="pb-2 text-right">เรทจาก Nethinat</th>
                        </tr>
                    </thead>
                    <tbody className="tabular-nums">
                        {rates.map(({ coins, cost_satang }) => (
                            <tr key={coins} className="border-b border-border last:border-b-0">
                                <th scope="row" className="py-1.5 text-left font-normal">{coins}</th>
                                <td className="text-right">{formatTHB(cost_satang)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {connection && rates.length === 0 && (
                <p className="text-xs text-muted-foreground">
                    Nethinat ยังไม่ได้ส่งเรทมาพร้อมยอดเครดิต
                </p>
            )}
        </section>
    );
}
