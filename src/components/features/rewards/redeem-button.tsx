"use client";

import { useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { redeemReward } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

export default function RedeemButton({ rewardId, disabled }: { rewardId: string; disabled: boolean }) {
    // คีย์ต่อการกดหนึ่งครั้ง: กดซ้ำระหว่างรอ = ผลเดิม ไม่ตัดดาวซ้ำ
    const [requestKey] = useState(() => crypto.randomUUID());
    const [pending, start] = useTransition();
    const [done, setDone] = useState(false);

    return (
        <div className="flex flex-col items-end gap-1">
            <Button
                size="sm"
                loading={pending}
                disabled={disabled || done}
                title={disabled ? "ดาวยังไม่พอหรือของรางวัลหมด" : undefined}
                onClick={() =>
                    start(async () => {
                        const res = await redeemReward({ reward_id: rewardId, request_key: requestKey });
                        // แลกสำเร็จ → ปุ่มเปลี่ยนเป็น "แลกแล้ว" (กดซ้ำไม่ได้)
                        if (toast.result(res, "แลกของรางวัลสำเร็จ")) {
                            setDone(true);
                            celebrate("reward");
                        }
                    })
                }
            >
                {done ? "แลกแล้ว" : "แลก"}
            </Button>
            {disabled && !done && <span className="text-xs text-muted-foreground">ดาวยังไม่พอ</span>}
        </div>
    );
}
