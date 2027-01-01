"use client";

import { Link2, ShoppingBag, X } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import type { Outfit } from "./discord-art";
import { type DiscordProduct, KIND_LABELS } from "./kinds";
import type { DiscordSet } from "./use-discord-set";

/** สรุปชุดที่เลือก: รายการ ราคารวม ซื้อทั้งชุด และลิงก์แชร์ (ใช้ทั้งแผงขวาของหน้าร้านและห้องลองสวม) */
export function DiscordSetSummary({ outfit, set, balance, onRemove }: {
    outfit: Outfit; set: DiscordSet;
    /** ยอดเงินในกระเป๋า (null = ยังไม่เข้าสู่ระบบ) */
    balance: number | null;
    onRemove: (item: DiscordProduct) => void;
}) {
    const items = Object.values(outfit);
    if (!items.length) return <p className="text-sm text-muted-foreground">ยังไม่ได้เลือกของ ใส่คู่กันได้หมวดละ 1 ชิ้น</p>;

    const waiting = items.filter((item) => !set.orders[item.sku]);
    const total = waiting.reduce((sum, item) => sum + item.price_satang, 0);
    const sharePath = `/discord-gifts?try=${items.map((item) => item.sku).join(",")}`;
    const wide = "h-auto min-h-11 w-full whitespace-normal py-2";

    return (
        <div className="space-y-3">
            <ul aria-label="ของที่เลือก" className="divide-y divide-border">
                {items.map((item) => (
                    <li key={item.sku} className="flex items-center gap-2 py-2">
                        <span className="min-w-0 flex-1">
                            <span className="block text-xs text-muted-foreground">{KIND_LABELS[item.kind]}</span>
                            <span className="block break-words text-sm font-medium">{item.name}</span>
                            {set.orders[item.sku] && (
                                <Link href={`/discord-gifts/orders/${set.orders[item.sku]}`} className="text-sm font-medium text-primary hover:underline">
                                    สั่งซื้อแล้ว · ดูลิงก์ของขวัญ
                                </Link>
                            )}
                        </span>
                        <span className="text-sm font-semibold tabular-nums">{formatTHB(item.price_satang)}</span>
                        <Button type="button" variant="ghost" size="icon" className="size-9" disabled={set.buying} aria-label={`ถอด ${item.name}`} onClick={() => onRemove(item)}>
                            <X aria-hidden="true" />
                        </Button>
                    </li>
                ))}
            </ul>
            {waiting.length > 0 && (
                <>
                    <p className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                        <span className="text-sm text-muted-foreground">รวม {waiting.length} ชิ้น</span>
                        <strong className="text-2xl tabular-nums text-primary">{formatTHB(total)}</strong>
                    </p>
                    {balance === null ? (
                        <Link href={`/login?next=${encodeURIComponent(sharePath)}`} className={cn(buttonVariants(), wide)}>เข้าสู่ระบบเพื่อซื้อชุดนี้</Link>
                    ) : balance < total && !set.buying ? (
                        <Link href="/account/wallet/topup" className={cn(buttonVariants({ variant: "outline" }), wide)}>
                            ยอดในกระเป๋า {formatTHB(balance)} ไม่พอ · เติมเงิน
                        </Link>
                    ) : (
                        <Button type="button" loading={set.buying} className={wide} onClick={() => void set.buy(waiting)}>
                            <ShoppingBag aria-hidden="true" />ซื้อทั้งชุดด้วยกระเป๋า
                        </Button>
                    )}
                </>
            )}
            {set.error && <p role="alert" className="text-sm text-destructive">{set.error}</p>}
            <CopyButton text={typeof window === "undefined" ? sharePath : window.location.origin + sharePath} label="คัดลอกลิงก์แชร์ชุดแต่งนี้"
                done="คัดลอกลิงก์แล้ว ส่งให้เพื่อนเปิดดูชุดนี้ได้เลย" variant="outline" className={wide}>
                <Link2 aria-hidden="true" />คัดลอกลิงก์แชร์ชุดนี้
            </CopyButton>
        </div>
    );
}
