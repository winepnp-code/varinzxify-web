"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { buyDiscordGift } from "@/app/actions/discord-gifts";
import { celebrate } from "@/components/effects/celebrate";
import { confirm, toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

import type { DiscordProduct } from "./kinds";

/**
 * ซื้อทั้งชุดจากห้องลองสวม: ยืนยันครั้งเดียว แล้วสั่งทีละชิ้น (1 ชิ้น = 1 ออเดอร์ = 1 ลิงก์ของขวัญ)
 * ใช้ใน discord-gift-shop.tsx (อยู่นอกหน้าต่าง ปิดหน้าต่างแล้วผลการซื้อไม่หาย)
 */
export function useDiscordSet(onPriceChanged: () => Promise<void>) {
    const router = useRouter();
    const lock = useRef(false);
    // เลขคำขอต่อชิ้น เก็บไว้จนรู้ว่าสำเร็จ → กดซ้ำหลังเน็ตหลุด API คืนออเดอร์เดิม ไม่หักเงินซ้ำ
    const requests = useRef(new Map<string, string>());
    /** sku → เลขออเดอร์ของชิ้นที่ซื้อแล้ว */
    const [orders, setOrders] = useState<Record<string, string>>({});
    const [buying, setBuying] = useState(false);
    const [error, setError] = useState("");

    /** สั่ง 1 ชิ้น คืนข้อความผิดพลาด (null = สำเร็จ) */
    async function order({ sku, price_satang }: DiscordProduct) {
        const key = `${sku}:${price_satang}`;
        const id = requests.current.get(key) ?? crypto.randomUUID();
        requests.current.set(key, id);
        try {
            const result = await buyDiscordGift(sku, price_satang, id);
            if (!result.ok) {
                if (result.code === "discord_gift_price_changed") await onPriceChanged();
                return result.message;
            }
            requests.current.delete(key);
            setOrders((current) => ({ ...current, [sku]: result.data.order_id }));
            return null;
        } catch {
            return "ยืนยันผลการซื้อไม่ได้ กดซื้ออีกครั้งเพื่อตรวจรายการเดิม จะไม่หักเงินซ้ำ";
        }
    }

    async function buy(items: DiscordProduct[]) {
        if (lock.current || !items.length) return;
        lock.current = true;
        try {
            const total = formatTHB(items.reduce((sum, item) => sum + item.price_satang, 0));
            const accepted = await confirm({
                title: `ซื้อ ${items.length} ชิ้น รวม ${total}`,
                description: "ได้ลิงก์ของขวัญแยกชิ้นละ 1 ลิงก์ ให้เข้าบัญชี Discord ที่ต้องการก่อนกดรับ",
                body: (
                    <ul className="space-y-1 text-sm">
                        {items.map((item) => (
                            <li key={item.sku} className="flex justify-between gap-3"><span className="min-w-0 break-words">{item.name}</span><span className="tabular-nums">{formatTHB(item.price_satang)}</span></li>
                        ))}
                    </ul>
                ),
                confirmText: `ชำระ ${total}`,
            });
            if (!accepted) return;
            setBuying(true);
            setError("");
            let done = 0;
            for (const item of items) {
                const problem = await order(item);
                if (problem) {
                    // ชิ้นนี้ไม่ผ่าน = หยุด ไม่สั่งชิ้นที่เหลือ
                    setError(`${done ? `ซื้อสำเร็จ ${done} จาก ${items.length} ชิ้น · ` : ""}${item.name}: ${problem}`);
                    break;
                }
                done++;
            }
            if (done === items.length) {
                toast.success(`สั่งซื้อครบ ${done} ชิ้นแล้ว`);
                celebrate("purchase"); // ฉลองครั้งเดียวทั้งชุด · ซื้อได้ไม่ครบไม่ฉลอง เพราะมีข้อความผิดพลาดให้อ่าน
            }
            if (done) router.refresh(); // ยอดกระเป๋าล่าสุด
        } finally {
            lock.current = false;
            setBuying(false);
        }
    }

    /** ถอด/เปลี่ยนชุด: ลืมผลของชิ้นนั้น เพื่อให้ใส่แล้วซื้อใหม่ได้ (ไม่ใส่ sku = ลืมทั้งหมด) */
    function forget(sku?: string) {
        setError("");
        setOrders(({ ...rest }) => { if (!sku) return {}; delete rest[sku]; return rest; });
    }

    return { orders, buying, error, buy, forget };
}

export type DiscordSet = ReturnType<typeof useDiscordSet>;
