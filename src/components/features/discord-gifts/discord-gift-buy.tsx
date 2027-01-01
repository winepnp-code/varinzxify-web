"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { celebrate } from "@/components/effects/celebrate";
import { buyDiscordGift } from "@/app/actions/discord-gifts";
import { Button, buttonVariants } from "@/components/ui/button";
import { confirm } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

/** ปุ่มซื้อ 1 ชิ้นด้วยกระเป๋า → action buyDiscordGift → หน้าสถานะ /discord-gifts/orders/[id] */
export function DiscordGiftBuy({ sku, name, price, balance, loginHref }: {
    sku: string; name: string; price: number;
    /** ยอดเงินในกระเป๋า (null = ยังไม่เข้าสู่ระบบ) */
    balance: number | null;
    loginHref: string;
}) {
    const router = useRouter();
    const lock = useRef(false);
    // กดซ้ำหลังเน็ตหลุดใช้เลขคำขอเดิม → API คืนออเดอร์เดิม ไม่หักเงินซ้ำ
    const request = useRef<{ key: string; id: string } | null>(null);
    const [pending, start] = useTransition();
    const [error, setError] = useState("");

    if (balance === null) return <Link href={loginHref} className={buttonVariants({ size: "sm" })}>เข้าสู่ระบบเพื่อซื้อ</Link>;
    if (balance < price) return (
        <Link href="/account/wallet/topup" className={buttonVariants({ size: "sm", variant: "outline" })}>
            เงินไม่พอ · เติมเงิน
        </Link>
    );

    async function buy() {
        if (lock.current) return;
        lock.current = true;
        const accepted = await confirm({ title: "ยืนยันซื้อของตกแต่ง Discord",
            description: `${name} · ${formatTHB(price)} จะได้เป็นลิงก์ของขวัญ ให้เข้าบัญชี Discord ที่ต้องการก่อนกดรับ`,
            confirmText: `ชำระ ${formatTHB(price)}` });
        if (!accepted) { lock.current = false; return; }
        const key = `${sku}:${price}`;
        if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
        const id = request.current.id;
        setError("");
        start(async () => {
            try {
                const result = await buyDiscordGift(sku, price, id);
                if (result.ok) {
                    celebrate("purchase", result.data.order_id);
                    return router.push(`/discord-gifts/orders/${result.data.order_id}`);
                }
                setError(result.message);
                if (result.code === "discord_gift_price_changed") router.refresh();
            } catch {
                setError("ยืนยันผลการซื้อไม่ได้ กรุณาลองรายการเดิมอีกครั้ง");
            } finally {
                lock.current = false;
            }
        });
    }

    return <div className="space-y-1">
        <Button type="button" size="sm" loading={pending} aria-label={`ซื้อ ${name} ${formatTHB(price)}`} onClick={() => void buy()}>
            ซื้อเลย
        </Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>;
}
