"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { gameTopupJobAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";

/**
 * ปุ่มจัดการงานเติมเกมที่ "ต้องตรวจสอบ" (หน้า /admin/game-delivery)
 *   ลองใหม่: ส่ง wePAY ซ้ำด้วย dest_ref เดิม (ถ้า wePAY เคยรับแล้วจะตอบซ้ำ ไม่ตัดเงินซ้ำ)
 *   ยืนยันสำเร็จ: ตรวจในเกม/ใน wePAY แล้วว่าเข้าจริง → ส่งมอบ
 *   คืนเงิน: คืนยอดของรายการนี้เข้ากระเป๋าลูกค้า (ทำได้ครั้งเดียว)
 * ส่ง → gameTopupJobAction (app/actions/admin.ts) → API POST /admin/game-topup/jobs/:item
 */
export default function GameJobActions({ item }: { item: string }) {
    const router = useRouter();
    const [note, setNote] = useState("");
    const [pending, start] = useTransition();

    function act(action: "retry" | "succeed" | "refund") {
        start(async () => {
            if (action !== "retry" && note.trim().length < 3) {
                toast.error("กรุณาใส่หมายเหตุ เช่น ตรวจใน wePAY แล้ว");
                return;
            }
            if (
                action === "refund" &&
                !(await confirm({
                    title: "คืนเงินรายการนี้เข้ากระเป๋าลูกค้า?",
                    description: "ตรวจใน wePAY ก่อนว่าไม่ได้เติมเข้าเกมจริง (ถ้าเติมไปแล้วจะเสียเงินซ้ำ)",
                    danger: true,
                }))
            )
                return;
            const r = await gameTopupJobAction(item, action, note.trim() || undefined);
            toast.result(r, action === "retry" ? "ส่งเข้าคิวใหม่แล้ว" : action === "succeed" ? "บันทึกว่าเติมสำเร็จแล้ว" : "คืนเงินแล้ว");
            if (r.ok) router.refresh();
        });
    }

    return (
        <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
                aria-label="หมายเหตุ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุ (จำเป็นเมื่อยืนยัน/คืนเงิน)"
                className="h-9 max-w-xs"
                maxLength={300}
            />
            <Button size="sm" variant="soft" loading={pending} onClick={() => act("retry")}>
                ลองใหม่
            </Button>
            <Button size="sm" variant="soft" disabled={pending} onClick={() => act("succeed")}>
                ยืนยันสำเร็จ
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => act("refund")}>
                คืนเงิน
            </Button>
        </div>
    );
}
