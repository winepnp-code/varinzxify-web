"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { buyDiscordGift } from "@/app/actions/discord-gifts";
import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators";

export function DiscordGiftBuy({ sku, name, price }: { sku: string; name: string; price: number }) {
    const router = useRouter();
    const lock = useRef(false);
    const request = useRef<{ price: number; id: string } | null>(null);
    const [pending, start] = useTransition();
    const [error, setError] = useState("");

    async function buy() {
        if (lock.current) return;
        lock.current = true;
        const accepted = await confirm({ title: "ยืนยันซื้อ Discord Gift", description: `${name} · ${formatTHB(price)}`,
            confirmText: "ชำระจากกระเป๋า" });
        if (!accepted) { lock.current = false; return; }
        if (!request.current || request.current.price !== price) request.current = { price, id: crypto.randomUUID() };
        const id = request.current.id;
        setError("");
        start(async () => {
            try {
                const result = await buyDiscordGift(sku, price, id);
                if (result.ok) router.push(`/discord-gifts/orders/${result.data.order_id}`);
                else setError(result.message);
            } catch {
                setError("ยืนยันผลการซื้อไม่ได้ กรุณาลองรายการเดิมอีกครั้ง");
            } finally {
                lock.current = false;
            }
        });
    }

    return <div className="space-y-2">
        <Button type="button" className="w-full" loading={pending} onClick={() => void buy()}>ซื้อด้วยกระเป๋า</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>;
}
