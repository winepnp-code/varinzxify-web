"use client";

import { useQuery } from "@tanstack/react-query";
import { QrCode, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { scanPayOptions, startScanPay } from "@/app/actions/scan-pay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

type Method = "wallet" | "scan";
type Kind = Parameters<typeof startScanPay>[0]["kind"];

/** ผลที่ยังไม่แน่ว่า API สร้าง QR ไปแล้วหรือไม่ → ใช้เลขคำขอเดิม กดใหม่ได้ QR เดิม */
const UNSURE = new Set(["api_unreachable", "http_error", "internal_error", "rate_limited"]);

/**
 * เลือกจ่ายด้วยกระเป๋าเงินหรือสแกนพร้อมเพย์ (ใช้ร่วมทุกหน้าที่ซื้อด้วยยอดเงิน)
 *   ยอดในกระเป๋าไม่พอ = เลือกพร้อมเพย์ให้เลย · ร้านปิดพร้อมเพย์ = เหลือกระเป๋าอย่างเดียวเหมือนเดิม
 *   scan() → สร้าง QR แล้วพาไป /pay/[id] · เงินเข้าแล้วระบบซื้อให้ ซื้อไม่สำเร็จเงินอยู่ในกระเป๋า
 */
export function usePayMethod({ total, balance }: { total: number | null; balance: number | null }) {
    const router = useRouter();
    const [chosen, setChosen] = useState<Method | null>(null);
    const request = useRef<{ intent: string; id: string } | null>(null);
    const options = useQuery({
        queryKey: ["scan-pay-options"],
        enabled: balance !== null, // null = ยังไม่เข้าสู่ระบบ
        queryFn: async () => {
            const result = await scanPayOptions();
            return result.ok ? result.data : null;
        },
        staleTime: 60_000,
    }).data;
    const short = total !== null && balance !== null && balance < total;
    const ready = Boolean(options?.available && (total === null || total <= options.max_satang));
    const method: Method = !ready ? "wallet" : short ? "scan" : (chosen ?? "wallet");

    /** คืนข้อความผิดพลาด หรือ null เมื่อกำลังพาไปหน้า QR */
    async function scan(kind: Kind, input: Record<string, unknown>) {
        const intent = JSON.stringify([kind, input]);
        if (request.current?.intent !== intent) request.current = { intent, id: crypto.randomUUID() };
        const result = await startScanPay({ kind, input, request_id: request.current.id });
        if (!result.ok) {
            if (!UNSURE.has(result.code)) request.current = null;
            return result.message;
        }
        request.current = null;
        router.push(`/pay/${result.data.id}`);
        return null;
    }

    return { method, ready, short, options, total, balance, setMethod: setChosen, scan };
}

export type PayMethodState = ReturnType<typeof usePayMethod>;

export function PayMethodPicker({ pay, disabled }: { pay: PayMethodState; disabled?: boolean }) {
    const name = useId();
    if (!pay.ready || pay.balance === null) return null;
    const { min_satang: min, fee_bps: fee } = pay.options!;
    const choices = [
        {
            id: "scan" as const,
            icon: QrCode,
            label: "สแกนพร้อมเพย์",
            hint: "จ่ายจากแอปธนาคารได้ทันที",
            off: false,
        },
        {
            id: "wallet" as const,
            icon: Wallet,
            label: "กระเป๋าเงิน",
            hint: pay.short ? `มี ${formatTHB(pay.balance)} ไม่พอ` : `มี ${formatTHB(pay.balance)}`,
            off: pay.short,
        },
    ];
    return (
        <fieldset disabled={disabled} className="space-y-2" data-guide="pay.method">
            <legend className="mb-2 text-sm font-medium">ชำระด้วย</legend>
            <div className="grid grid-cols-2 gap-2">
                {choices.map(({ id, icon: Icon, label, hint, off }) => (
                    <label
                        key={id}
                        className={cn(
                            "flex min-w-0 flex-col gap-1 rounded-xl border p-3 text-sm transition has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                            pay.method === id ? "border-primary bg-primary/8" : "border-border bg-card",
                            off ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-primary/50",
                        )}
                    >
                        <input
                            type="radio"
                            name={name}
                            className="sr-only"
                            checked={pay.method === id}
                            disabled={off}
                            onChange={() => pay.setMethod(id)}
                        />
                        <Icon className="size-5 text-primary" aria-hidden="true" />
                        <span className="font-medium">{label}</span>
                        <span className="text-xs text-muted-foreground">{hint}</span>
                    </label>
                ))}
            </div>
            {pay.method === "scan" && (
                <p className="text-xs text-muted-foreground">
                    จ่ายแล้วระบบสั่งซื้อให้ทันที · ถ้าซื้อไม่สำเร็จ เงินเข้ากระเป๋าและแจ้งเตือนให้ทราบ
                    {pay.total !== null && pay.total < min && ` · QR ขั้นต่ำ ${formatTHB(min)} ส่วนเกินเก็บไว้ในกระเป๋า`}
                    {fee > 0 && ` · มีค่าธรรมเนียม ${fee / 100}%`}
                </p>
            )}
        </fieldset>
    );
}
