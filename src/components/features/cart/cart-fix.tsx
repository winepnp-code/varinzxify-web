"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { fixCart } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

/** มีรายการที่หมด/ปิดขาย/เหลือไม่ครบ: กดครั้งเดียวเอาออกหรือลดจำนวนให้ แล้วไปจ่ายรายการที่เหลือ ← app/(main)/cart/page.tsx */
export default function CartFix({ lines, allGone }: { lines: { id: string; left: number }[]; allGone: boolean }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const fix = () =>
        start(async () => {
            const res = await fixCart(lines);
            if (!res.ok) return void toast.error(res.message);
            if (!allGone) router.push("/checkout");
        });
    return (
        <>
            <p className="text-sm text-destructive">บางรายการหมดหรือเหลือไม่ครบ กรุณาปรับตะกร้าก่อนชำระเงิน</p>
            <Button size="lg" loading={pending} onClick={fix}>
                {allGone
                    ? "นำรายการที่หมดออก"
                    : lines.every((l) => l.left === 0)
                      ? "นำรายการที่หมดออก แล้วซื้อที่เหลือ"
                      : "ปรับจำนวนตามที่เหลือ แล้วซื้อต่อ"}
            </Button>
        </>
    );
}
