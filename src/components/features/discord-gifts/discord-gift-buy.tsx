"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { celebrate } from "@/components/effects/celebrate";
import { buyDiscordGift } from "@/app/actions/discord-gifts";
import { PayMethodPicker, usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

/** ปุ่มซื้อ 1 ชิ้น → กล่องยืนยัน (เลือกกระเป๋าหรือสแกนพร้อมเพย์) → หน้าสถานะ /discord-gifts/orders/[id] หรือ /pay/[id] */
export function DiscordGiftBuy({ sku, name, price, balance, loginHref }: {
    sku: string; name: string; price: number;
    /** ยอดเงินในกระเป๋า (null = ยังไม่เข้าสู่ระบบ) */
    balance: number | null;
    loginHref: string;
}) {
    const router = useRouter();
    // กดซ้ำหลังเน็ตหลุดใช้เลขคำขอเดิม → API คืนออเดอร์เดิม ไม่หักเงินซ้ำ
    const request = useRef<{ key: string; id: string } | null>(null);
    const [open, setOpen] = useState(false);
    const [pending, start] = useTransition();
    const [error, setError] = useState("");
    const pay = usePayMethod({ total: price, balance });

    if (balance === null) return <Link href={loginHref} className={buttonVariants({ size: "sm" })}>เข้าสู่ระบบเพื่อซื้อ</Link>;
    if (pay.short && pay.method === "wallet") return (
        <Link href="/account/wallet/topup" className={buttonVariants({ size: "sm", variant: "outline" })}>
            เงินไม่พอ · เติมเงิน
        </Link>
    );

    function buy() {
        setError("");
        start(async () => {
            try {
                if (pay.method === "scan") {
                    setError((await pay.scan("discord", { sku, expected_satang: price })) ?? "");
                    return;
                }
                const key = `${sku}:${price}`;
                if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
                const result = await buyDiscordGift(sku, price, request.current.id);
                if (result.ok) {
                    celebrate("purchase", result.data.order_id);
                    return router.push(`/discord-gifts/orders/${result.data.order_id}`);
                }
                setError(result.message);
                if (result.code === "discord_gift_price_changed") router.refresh();
            } catch {
                setError("ยืนยันผลการซื้อไม่ได้ กรุณาลองรายการเดิมอีกครั้ง");
            }
        });
    }

    return <>
        <Button type="button" size="sm" aria-label={`ซื้อ ${name} ${formatTHB(price)}`} onClick={() => { setError(""); setOpen(true); }}>
            ซื้อเลย
        </Button>
        <Modal open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }} size="sm" title="ยืนยันซื้อของตกแต่ง Discord"
            description={`${name} · ${formatTHB(price)} จะได้เป็นลิงก์ของขวัญ ให้เข้าบัญชี Discord ที่ต้องการก่อนกดรับ`}>
            <div className="space-y-4">
                <PayMethodPicker pay={pay} disabled={pending} />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="button" className="w-full" loading={pending} onClick={buy}>
                    {pay.method === "scan" ? "สร้าง QR สแกนจ่าย" : "ชำระจากกระเป๋า"} {formatTHB(price)}
                </Button>
            </div>
        </Modal>
    </>;
}
