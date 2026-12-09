"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { redeemReward } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";

export default function RedeemButton({ rewardId, disabled }: { rewardId: string; disabled: boolean }) {
    // คีย์ต่อการกดหนึ่งครั้ง: กดซ้ำระหว่างรอ = ผลเดิม ไม่ตัดดาวซ้ำ
    const [requestKey] = useState(() => crypto.randomUUID());
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

    return (
        <div className="flex flex-col items-end gap-1">
            <Button
                size="sm"
                disabled={disabled || pending || msg?.ok}
                title={disabled ? "ดาวยังไม่พอหรือของรางวัลหมด" : undefined}
                onClick={() =>
                    start(async () => {
                        const res = await redeemReward({ reward_id: rewardId, request_key: requestKey });
                        setMsg(res.ok ? { ok: true, text: "แลกสำเร็จ" } : { ok: false, text: res.message });
                    })
                }
            >
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {msg?.ok ? "แลกแล้ว" : "แลก"}
            </Button>
            {disabled && !msg && <span className="text-xs text-muted-foreground">ดาวยังไม่พอ</span>}
            {msg && (
                <span role="status" className={msg.ok ? "text-xs text-success" : "text-xs text-destructive"}>
                    {msg.text}
                </span>
            )}
        </div>
    );
}
